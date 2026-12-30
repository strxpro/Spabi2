import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient, isAuthorized } from "@/lib/adminServer";
import { applyPending, closePending, getPending, runAgent, type AgentResult } from "@/lib/bot/agent";
import { aiConfigured, transcribe } from "@/lib/bot/groq";
import { runTool } from "@/lib/bot/tools";
import { buildReport } from "@/lib/report";
import {
  adminChatIds,
  answerCallback,
  downloadFile,
  editMarkup,
  editText,
  esc,
  sendText,
  sendTyping,
  type Markup,
} from "@/lib/bot/telegram";
import {
  adminPanel,
  categoriesPanel,
  categoryView,
  confirmMarkup,
  examplesPanel,
  HELP,
  KB,
  mainKeyboard,
  messagesView,
  optionsMarkup,
  photoMarkup,
  reviewsView,
  switchesPanel,
  toggleSwitch,
} from "@/lib/bot/ui";

/**
 * Webhook bota Telegram (@SpabiNextBot).
 *
 *  • Przyciski ZAMÓWIEŃ (accetta_…, pronto_…, annulla_… itd.) i odpowiedzi
 *    kuchni na „Scrivi il messaggio per l'ordine #…" → przekazujemy 1:1 do
 *    Make (dotychczasowe scenariusze działają bez zmian).
 *  • Przyciski bota (callback „bot:…") → szybkie akcje bez AI.
 *  • Przyciski klawiatury głównej → gotowe ekrany bez AI (natychmiast).
 *  • Reszta (tekst / zdjęcie / głosówka) → asystent AI, odpowiedź po włosku.
 *
 * Telegram czeka krótko, więc 200 zwracamy od razu, a pracę robimy w after().
 */
export const dynamic = "force-dynamic";
export const maxDuration = 120;

const MAKE_FORWARD = () => process.env.MAKE_TELEGRAM_FORWARD_URL;

type TgMessage = {
  message_id: number;
  chat: { id: number; type: string; title?: string; first_name?: string };
  from?: { id: number; first_name?: string; username?: string; is_bot?: boolean };
  text?: string;
  caption?: string;
  photo?: { file_id: string; width: number; height: number }[];
  document?: { file_id: string; mime_type?: string; file_name?: string };
  voice?: { file_id: string };
  audio?: { file_id: string };
  reply_to_message?: { text?: string; from?: { is_bot?: boolean } };
};
type Callback = { id: string; data?: string; from: { id: number; first_name?: string }; message?: { message_id: number; chat: { id: number; type: string } } };
type Update = { update_id: number; message?: TgMessage; callback_query?: Callback };

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("unauthorized", { status: 401 });
  }
  const raw = await request.text();
  let upd: Update;
  try {
    upd = JSON.parse(raw) as Update;
  } catch {
    return Response.json({ ok: true });
  }
  const origin = new URL(request.url).origin;
  const cb = upd.callback_query;
  const msg = upd.message;

  // nasze przyciski
  if (cb?.data?.startsWith("bot:")) {
    after(() => handleCallback(cb, origin).catch((e) => console.error("[tg] callback", e)));
    return Response.json({ ok: true });
  }

  // przyciski zamówień + odpowiedzi kuchni → Make
  const forMake = Boolean(cb) || Boolean(msg?.reply_to_message?.text?.includes("Scrivi il messaggio per l'ordine"));
  if (forMake) {
    after(async () => {
      const hook = MAKE_FORWARD();
      if (!hook) return console.error("[tg] brak MAKE_TELEGRAM_FORWARD_URL: przyciski zamówień nie mają dokąd trafić");
      try {
        await fetch(hook, { method: "POST", headers: { "content-type": "application/json" }, body: raw });
      } catch (e) {
        console.error("[tg] forward to Make failed", e);
      }
    });
    return Response.json({ ok: true });
  }

  if (msg && !msg.from?.is_bot) {
    after(() => handleMessage(msg, origin).catch((e) => console.error("[tg] handle", e)));
  }
  return Response.json({ ok: true });
}

async function isAdmin(chatId: number): Promise<boolean> {
  if (adminChatIds().has(String(chatId))) return true;
  const db = adminClient();
  if (!db) return false;
  const { data } = await db.from("bot_admins").select("chat_id").eq("chat_id", chatId).limit(1);
  return Boolean(data?.length);
}

/** W prywatnym czacie zawsze pokazujemy klawiaturę główną. */
const kbFor = (chatType: string): Markup | undefined => (chatType === "private" ? mainKeyboard : undefined);

// ---------------------------------------------------------------------------
// Wiadomości
// ---------------------------------------------------------------------------
async function handleMessage(msg: TgMessage, origin: string) {
  const chatId = msg.chat.id;
  const db = adminClient();
  const text = (msg.text ?? msg.caption ?? "").trim();

  // parowanie: /login <hasło panelu admina> (tylko w prywatnej rozmowie)
  const login = text.match(/^\/login(?:@\w+)?\s+(.+)$/i);
  if (login) {
    if (msg.chat.type !== "private") return sendText(chatId, "🔒 Per sicurezza usa /login solo in chat privata con me.");
    if (!db) return sendText(chatId, "⚠️ Database non configurato.");
    if (!isAuthorized(login[1].trim())) return sendText(chatId, "❌ <b>Password errata.</b>");
    await db.from("bot_admins").upsert({ chat_id: chatId, name: msg.from?.first_name ?? msg.chat.first_name ?? null });
    return sendText(chatId, `<b>✅ Accesso fatto!</b>\n\n${HELP}`, mainKeyboard);
  }

  if (!(await isAdmin(chatId))) {
    if (msg.chat.type === "private") {
      await sendText(
        chatId,
        `<b>👋 Ciao!</b>\nQuesto bot è riservato allo staff di <b>Spabi Next</b>.\n\nSe sei il titolare scrivi:\n<code>/login password-del-pannello</code>`
      );
    }
    return;
  }
  if (!db) return sendText(chatId, "⚠️ Manca SUPABASE_SERVICE_ROLE_KEY sul server.");

  // ---- comandi e pulsanti rapidi (senza AI, istantanei) ----
  const cmd = text.match(/^\/(\w+)(?:@\w+)?/)?.[1]?.toLowerCase();
  const quick = await quickScreen(db, cmd, text, chatId, origin);
  if (quick) return sendText(chatId, quick.text, quick.markup ?? kbFor(msg.chat.type));

  if (!(await aiConfigured())) return sendText(chatId, "⚠️ Manca la chiave dell'AI (GROQ_API_KEY) sul server.");

  await sendTyping(chatId);
  const typing = setInterval(() => void sendTyping(chatId), 4500);
  try {
    let userText = text;

    // 🎤 vocale → testo (Whisper, con sostituto)
    const voice = msg.voice ?? msg.audio;
    if (voice) {
      const f = await downloadFile(voice.file_id);
      if (!f) return sendText(chatId, "⚠️ Non riesco a scaricare il vocale, riprova.");
      const heard = await transcribe(f.bytes, f.path.split("/").pop() || "voice.ogg").catch(() => "");
      if (!heard) return sendText(chatId, "🤔 Non ho capito il vocale, puoi ripetere o scriverlo?");
      userText = `${heard}${text ? `\n${text}` : ""}`;
      await sendText(chatId, `🎤 <i>«${esc(heard)}»</i>`);
    }

    // 📷 foto → bucket „media"
    const photoId = msg.photo?.at(-1)?.file_id ?? (msg.document?.mime_type?.startsWith("image/") ? msg.document.file_id : undefined);
    let imageDataUrl: string | undefined;
    let photo: string | undefined;
    if (photoId) {
      const saved = await savePhoto(db, chatId, photoId);
      if ("error" in saved) return sendText(chatId, saved.error);
      // senza didascalia → pulsanti (niente AI, niente attesa)
      if (!userText) {
        await db.from("bot_messages").insert({ chat_id: chatId, role: "user", content: `[FOTO: ${saved.url}] (in attesa di istruzioni)` });
        return sendText(chatId, "<b>📷 Foto ricevuta!</b>\nCosa ne faccio?", photoMarkup(saved.id));
      }
      imageDataUrl = saved.dataUrl;
      photo = saved.url;
      userText = `[FOTO: ${saved.url}]\n${userText}`;
    }

    if (!userText) return;
    const answer = await runAgent({ db, chatId, origin, text: userText, imageDataUrl, meta: { via: "telegram", voice: Boolean(voice), photo } });
    await deliver(chatId, answer, msg.chat.type, origin);
  } catch (e) {
    console.error("[tg] agent", e);
    await sendText(chatId, "⚠️ <b>Ops, l'AI è momentaneamente occupata.</b>\nRiprova tra qualche secondo 🙏");
  } finally {
    clearInterval(typing);
  }
}

/** Ekrany bez AI: komendy i przyciski klawiatury głównej. */
async function quickScreen(db: SupabaseClient, cmd: string | undefined, text: string, chatId: number, origin: string) {
  if (cmd === "start" || cmd === "help" || cmd === "menu" || text === KB.help) return { text: HELP, markup: mainKeyboard };
  if (text === KB.examples || cmd === "esempi") return examplesPanel();
  if (text === KB.admin || cmd === "admin") return adminPanel(origin);
  if (cmd === "stato" || text === KB.switches) return switchesPanel(db);
  if (cmd === "oggi" || text === KB.report) return { text: await buildReport(db) };
  if (text === KB.messages) return messagesView(db);
  if (text === KB.reviews) return reviewsView(db);
  if (text === KB.menu) return categoriesPanel(db);
  if (text === KB.orders) {
    const out = await runTool("list_orders", "{}", { db, chatId, origin });
    return { text: `<b>🧾 Ordini di oggi</b>\n\n${esc(out)}` };
  }
  if (cmd === "dimentica") {
    await db.from("bot_messages").delete().eq("chat_id", chatId);
    return { text: "🧹 <b>Conversazione azzerata.</b>\n<i>La memoria permanente resta.</i>" };
  }
  return null;
}

async function savePhoto(
  db: SupabaseClient,
  chatId: number,
  fileId: string
): Promise<{ error: string } | { id: number; url: string; dataUrl?: string }> {
  const f = await downloadFile(fileId);
  if (!f) return { error: "⚠️ Non riesco a scaricare la foto, riprova." };
  const ext = (f.path.split(".").pop() || "jpg").toLowerCase();
  const mime = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";
  const key = `telegram/${new Date().toISOString().slice(0, 10)}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const up = await db.storage.from("media").upload(key, f.bytes, { contentType: mime, upsert: false });
  if (up.error) return { error: `⚠️ Non riesco a salvare la foto: ${esc(up.error.message)}` };
  const url = db.storage.from("media").getPublicUrl(key).data.publicUrl;
  const { data } = await db.from("bot_uploads").insert({ chat_id: chatId, url }).select("id").single();
  const dataUrl = f.bytes.byteLength < 3_500_000 ? `data:${mime};base64,${Buffer.from(f.bytes).toString("base64")}` : undefined;
  return { id: Number(data?.id ?? 0), url, dataUrl };
}

// ---------------------------------------------------------------------------
// Przyciski „bot:…"
// ---------------------------------------------------------------------------
async function handleCallback(cb: Callback, origin: string) {
  const chatId = cb.message?.chat.id;
  const msgId = cb.message?.message_id;
  if (!chatId || !msgId) return answerCallback(cb.id);
  if (!(await isAdmin(chatId))) return answerCallback(cb.id, "Non autorizzato");
  const db = adminClient();
  if (!db) return answerCallback(cb.id, "Database non configurato");

  const [, kind, ...rest] = (cb.data ?? "").split(":");
  const arg = rest.join(":");

  switch (kind) {
    case "t": {
      // przełącznik → zapis + odświeżenie panelu w miejscu
      const done = await toggleSwitch(db, arg);
      await answerCallback(cb.id, done ? `✅ ${done}` : "Sconosciuto");
      const p = await switchesPanel(db);
      await editText(chatId, msgId, p.text, p.markup);
      return;
    }
    case "p": {
      await answerCallback(cb.id);
      const p = arg === "menu" ? await categoriesPanel(db) : await switchesPanel(db);
      await editText(chatId, msgId, p.text, p.markup);
      return;
    }
    case "c": {
      await answerCallback(cb.id);
      const p = await categoryView(db, arg);
      await editText(chatId, msgId, p.text, p.markup);
      return;
    }
    case "r": {
      if (arg === "read") {
        await db.from("messages").update({ read: true }).eq("read", false);
        await answerCallback(cb.id, "✔️ Segnati come letti");
        const p = await messagesView(db);
        await editText(chatId, msgId, p.text, p.markup);
      }
      return;
    }
    case "v": {
      const [act, id] = arg.split(":");
      await db.from("reviews").update({ approved: act === "s" }).eq("id", Number(id));
      await answerCallback(cb.id, act === "s" ? "👁 Recensione visibile" : "🙈 Recensione nascosta");
      const p = await reviewsView(db);
      await editText(chatId, msgId, p.text, p.markup);
      return;
    }
    case "f": {
      // pulsanti sotto una foto senza didascalia
      const [act, id] = arg.split(":");
      await answerCallback(cb.id);
      await editMarkup(chatId, msgId);
      const { data } = await db.from("bot_uploads").select("url").eq("id", Number(id)).limit(1);
      const url = data?.[0]?.url as string | undefined;
      if (!url) return sendText(chatId, "⚠️ Non trovo più questa foto, rimandala.");
      if (act === "d") {
        await db.from("bot_messages").insert({ chat_id: chatId, role: "user", content: `[FOTO: ${url}] Questa foto è di un piatto del menu.` });
        await db.from("bot_messages").insert({ chat_id: chatId, role: "assistant", content: "Di quale piatto è la foto?" });
        return sendText(chatId, "<b>🍕 Di quale piatto è?</b>\nScrivimi il nome (es. <i>Bufalina</i>).");
      }
      const instruction = act === "g" ? "Mettila in galleria (e accendi la galleria se è spenta)." : "Leggi il menu in questa foto e aggiorna il sito (prezzi, nomi, piatti nuovi).";
      let dataUrl: string | undefined;
      if (act === "m") {
        const r = await fetch(url);
        if (r.ok) dataUrl = `data:${r.headers.get("content-type") ?? "image/jpeg"};base64,${Buffer.from(await r.arrayBuffer()).toString("base64")}`;
      }
      return runAndReply(db, chatId, origin, `[FOTO: ${url}]\n${instruction}`, dataUrl, cb.message?.chat.type ?? "private");
    }
    case "k": {
      // ✅ / ✏️ / ❌ pod listą zmian
      await editMarkup(chatId, msgId);
      if (arg === "y") {
        await answerCallback(cb.id, "⏳ Applico…");
        return sendText(chatId, (await applyPending(db, chatId, origin)).html, kbFor(cb.message?.chat.type ?? "private"));
      }
      if (arg === "n") {
        await closePending(db, chatId, "CANCELLED");
        await db.from("bot_messages").insert({ chat_id: chatId, role: "assistant", content: "Modifiche annullate dal titolare, niente è stato cambiato." });
        await answerCallback(cb.id, "❌ Annullato");
        return sendText(chatId, "<b>❌ Annullato</b>" + NL + "<i>Non ho cambiato niente sul sito.</i>", kbFor(cb.message?.chat.type ?? "private"));
      }
      await answerCallback(cb.id);
      const p = await getPending(db, chatId);
      if (!p) return sendText(chatId, "<b>🤷 Non c'è più niente in attesa.</b>");
      return sendText(
        chatId,
        "<b>✏️ Cosa cambio?</b>" + NL + "Scrivimi o dimmi a voce cosa modificare, ad esempio:" + NL +
          "• <i>la Diavola a 10 invece di 9,50</i>" + NL + "• <i>togli la seconda riga</i>" + NL + "• <i>aggiungi anche la Margherita a 7</i>" + NL + NL +
          "<i>Poi ti rimostro la lista aggiornata da confermare.</i>"
      );
    }
    case "s": {
      // propozycja z odpowiedzi AI → jakby właściciel to napisał
      await answerCallback(cb.id);
      await editMarkup(chatId, msgId);
      await sendText(chatId, `👉 <i>${esc(arg)}</i>`);
      return runAndReply(db, chatId, origin, arg, undefined, cb.message?.chat.type ?? "private");
    }
  }
  return answerCallback(cb.id);
}

async function runAndReply(db: SupabaseClient, chatId: number, origin: string, text: string, imageDataUrl: string | undefined, chatType: string) {
  await sendTyping(chatId);
  const typing = setInterval(() => void sendTyping(chatId), 4500);
  try {
    const a = await runAgent({ db, chatId, origin, text, imageDataUrl, meta: { via: "telegram", photo: text.match(/\[FOTO:\s*([^\]\s]+)/)?.[1] } });
    await deliver(chatId, a, chatType, origin);
  } catch (e) {
    console.error("[tg] agent", e);
    await sendText(chatId, "⚠️ <b>Ops, l'AI è momentaneamente occupata.</b>\nRiprova tra qualche secondo 🙏");
  } finally {
    clearInterval(typing);
  }
}

const NL = String.fromCharCode(10);

/** Wysyła wynik agenta: plan zmian → ✅/✏️/❌, admin → jednorazowe wejście, reszta → opcje. */
async function deliver(chatId: number, a: AgentResult, chatType: string, origin: string) {
  if (a.pending) await sendText(chatId, a.text, confirmMarkup);
  else await sendText(chatId, a.text, optionsMarkup(a.options) ?? kbFor(chatType));
  if (a.admin) {
    const p = await adminPanel(origin);
    await sendText(chatId, p.text, p.markup);
  }
}
