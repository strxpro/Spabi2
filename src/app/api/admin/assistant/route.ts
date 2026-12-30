import { createHash } from "node:crypto";
import { adminClient, isAuthorized } from "@/lib/adminServer";
import { applyPending, closePending, ownerChat, runAgent } from "@/lib/bot/agent";
import { aiConfigured, transcribe } from "@/lib/bot/groq";
import type { PlanEdit } from "@/lib/bot/plan";
import { esc, sendText, telegramConfigured } from "@/lib/bot/telegram";
import { confirmMarkup, optionsMarkup } from "@/lib/bot/ui";

/**
 * ASYSTENT W PANELU: ta sama rozmowa co na Telegramie, w obie strony.
 * GET  ?v=…                                  → historia (albo { same: true }, gdy nic nowego)
 * POST multipart { audio?, photo?, text? } / JSON { text }
 * POST { action: "confirm", edits? } | { action: "cancel" } | { action: "clear" }
 * Nic nie zmienia się na stronie, dopóki ktoś nie dotknie „Conferma".
 */
export const dynamic = "force-dynamic";
export const maxDuration = 120;

type Line = { id: number; at: string; who: "me" | "ai" | "plan" } & Record<string, unknown>;
type Row = { id: number; role: string; content: string; meta: Record<string, unknown> | null; created_at: string };

export async function GET(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const chat = await ownerChat(db);
  const { data } = await db.from("bot_messages").select("id,role,content,meta,created_at").eq("chat_id", chat).order("id", { ascending: false }).limit(90);
  const lines = ((data ?? []) as Row[]).reverse().flatMap((r): Line[] => {
    const m = r.meta ?? {};
    const base = { id: r.id, at: r.created_at };
    if (r.role === "tool") return Array.isArray(m.items) ? [{ ...base, who: "plan", status: r.content, items: m.items, errors: m.errors ?? [], added: m.added ?? [] }] : [];
    if (m.hide || /^\[sistema:|\[azioni eseguite:/.test(r.content)) return [];
    if (r.role === "user") return [{ ...base, who: "me", text: typeof m.show === "string" ? m.show : r.content.replace(/\[(FOTO|CONTENUTO DELLA FOTO):[^\]]*\]\s*/g, "").trim(), via: m.via ?? "telegram", voice: m.voice === true, photo: m.photo ?? r.content.match(/\[FOTO:\s*([^\]\s]+)/)?.[1] }];
    return [{ ...base, who: "ai", html: typeof m.html === "string" ? m.html : esc(r.content.replace(/\s*OPZIONI\s*:.*$/i, "")), options: m.options ?? [], report: m.kind === "report" }];
  });
  const v = createHash("sha1").update(JSON.stringify(lines)).digest("base64url").slice(0, 12);
  if (new URL(request.url).searchParams.get("v") === v) return Response.json({ ok: true, same: true });
  return Response.json({ ok: true, v, lines, telegram: telegramConfigured() && chat !== -1 });
}

export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const origin = new URL(request.url).origin;
  const chat = await ownerChat(db);
  /** To, co dzieje się w panelu, widać też na Telegramie. */
  const mirror = async (html: string, markup?: Parameters<typeof sendText>[2]) => {
    if (telegramConfigured() && chat !== -1) await sendText(chat, html, markup).catch(() => {});
  };

  let text = "";
  let heard = "";
  let photo = "";
  let imageDataUrl: string | undefined;
  if (request.headers.get("content-type")?.includes("multipart/form-data")) {
    const form = await request.formData();
    text = String(form.get("text") ?? "").trim().slice(0, 4000);
    const audio = form.get("audio");
    if (audio instanceof File) {
      if (audio.size < 800) return Response.json({ ok: false, error: "no-audio" }, { status: 400 });
      if (audio.size > 4_000_000) return Response.json({ ok: false, error: "audio-too-long" }, { status: 413 });
      if (!(await aiConfigured())) return Response.json({ ok: false, error: "no-ai" }, { status: 503 });
      heard = await transcribe(await audio.arrayBuffer(), audio.name || "voce.webm").catch((e) => (console.error("[assistant] voce", e), ""));
      if (!heard) return Response.json({ ok: false, error: "not-heard" }, { status: 422 });
      text = [heard, text].filter(Boolean).join("\n");
    }
    const pic = form.get("photo");
    if (pic instanceof File) {
      const ext = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" }[pic.type];
      if (!ext || pic.size > 4_000_000) return Response.json({ ok: false, error: "photo" }, { status: 415 });
      const buf = await pic.arrayBuffer();
      const key = `sito/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
      const up = await db.storage.from("media").upload(key, buf, { contentType: pic.type, cacheControl: "31536000" });
      if (up.error) return Response.json({ ok: false, error: "photo" }, { status: 500 });
      photo = db.storage.from("media").getPublicUrl(key).data.publicUrl;
      imageDataUrl = `data:${pic.type};base64,${Buffer.from(buf).toString("base64")}`;
      text = `[FOTO: ${photo}]\n${text || "Guarda la foto e proponi tu cosa farne: se è un piatto del menu chiedi conferma, se è un listino prepara le modifiche."}`;
    }
  } else {
    const b = (await request.json().catch(() => ({}))) as { text?: string; action?: string; edits?: PlanEdit[] };
    if (b.action === "confirm") {
      const r = await applyPending(db, chat, origin, Array.isArray(b.edits) ? b.edits.slice(0, 200) : []);
      await mirror(r.html);
      return Response.json({ ok: true, errors: r.errors, added: r.added });
    }
    if (b.action === "cancel") {
      await closePending(db, chat, "CANCELLED");
      await db.from("bot_messages").insert({ chat_id: chat, role: "assistant", content: "Modifiche annullate dal titolare, niente è stato cambiato.", meta: { hide: true } });
      return Response.json({ ok: true });
    }
    if (b.action === "clear") {
      await db.from("bot_messages").delete().eq("chat_id", chat);
      return Response.json({ ok: true });
    }
    text = String(b.text ?? "").trim().slice(0, 4000);
  }
  if (!text) return Response.json({ ok: false, error: "empty" }, { status: 400 });
  if (!(await aiConfigured())) return Response.json({ ok: false, error: "no-ai" }, { status: 503 });
  try {
    const a = await runAgent({ db, chatId: chat, origin, text, imageDataUrl, meta: { via: "panel", voice: Boolean(heard), photo: photo || undefined } });
    await mirror(`<i>Dal pannello:</i> ${esc(text.replace(/\[FOTO:[^\]]*\]\s*/g, "📷 "))}`);
    await mirror(a.text, a.pending ? confirmMarkup : optionsMarkup(a.options));
    return Response.json({ ok: true, heard, pending: a.pending });
  } catch (e) {
    console.error("[assistant]", e);
    return Response.json({ ok: false, heard, error: "ai-busy" }, { status: 503 });
  }
}
