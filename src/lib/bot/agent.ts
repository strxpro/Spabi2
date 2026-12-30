import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyChatId } from "./telegram";
import { chat, type ChatMsg, type ChatPart } from "./groq";
import { MUTATING, previewCalls, runTool, TOOLS, type PlannedCall, type ToolCtx } from "./tools";

/**
 * Pętla agenta: wiadomość właściciela (tekst / zdjęcie / głosówka) → model
 * decyduje, które narzędzia wywołać — także KILKA naraz — i odpowiada PO
 * WŁOSKU. Historia rozmowy i trwałe notatki są w bazie (bot_messages /
 * bot_memory), więc bot pamięta kontekst między wiadomościami.
 *
 * ZMIANY NA STRONIE NIE WYKONUJĄ SIĘ OD RAZU: narzędzia z listy MUTATING
 * trafiają do „planu", który bot pokazuje jako czytelną listę z przyciskami
 * ✅ Conferma / ✏️ Modifica / ❌ Annulla. Plan czeka w bot_messages
 * (role='tool', content='PENDING', meta={calls}). „Modifica" + nowa wiadomość
 * = model dostaje stary plan i układa nowy, kompletny.
 */

/**
 * Jedna rozmowa właściciela: ta sama na Telegramie i w panelu. Bierzemy główny czat bota,
 * a gdy bota nie ma (demo), panel prowadzi własną rozmowę pod numerem −1.
 */
export async function ownerChat(db: SupabaseClient): Promise<number> {
  const env = Number(notifyChatId());
  if (env) return env;
  const { data } = await db.from("bot_admins").select("chat_id").order("created_at", { ascending: true }).limit(1);
  return Number(data?.[0]?.chat_id) || -1;
}

const HISTORY = 30; // ile ostatnich wiadomości z rozmowy podajemy modelowi
const MAX_STEPS = 8; // zabezpieczenie przed pętlą narzędzi

function systemPrompt(notes: { id: number; note: string }[]) {
  const now = new Date().toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "full", timeStyle: "short" });
  return `Sei "Spabi", l'assistente su Telegram della pizzeria Spabi Next (Piazza Villamarina 28, Santa Teresa Gallura, Sardegna).
Parli con il titolare e lo staff. RISPONDI SEMPRE IN ITALIANO, in modo breve, chiaro e cordiale.
Adesso è ${now}.

STILE DEI MESSAGGI (Telegram, formato HTML):
• Prima riga = titolo corto con un'emoji, in grassetto: <b>📋 Ecco il menu</b>
• Poi righe brevi, elenchi con "•", valori importanti in <b>grassetto</b>.
• Usa SOLO i tag <b> e <i>. Niente Markdown (**, #), niente tabelle.
• Massimo ~12 righe; se l'elenco è lungo raggruppa per categoria.
• PULSANTI: quando fai una domanda o ci sono passi successivi utili, chiudi con UNA riga finale
  OPZIONI: scelta 1 | scelta 2 | scelta 3
  (2–4 scelte, max 28 caratteri, scritte come le direbbe il titolare). Diventano pulsanti.

COSA PUOI FARE: menu (prezzi, piatti, ingredienti, note, foto, nascondere/mostrare, categorie), TUTTI i testi del sito, orari di apertura, contatti e social, Wi-Fi, coperto, colori, foto fisse, sezioni visibili, interruttori del sito, galleria foto, recensioni, messaggi dal sito, chat e-mail con i clienti, ordini e report, accesso al pannello admin.

CONFERMA DELLE MODIFICHE (importante):
• Gli strumenti che CAMBIANO qualcosa non vengono eseguiti subito: vengono messi in una lista "da confermare" e il titolare vede i pulsanti ✅ Conferma / ✏️ Modifica / ❌ Annulla.
• Quindi chiama TUTTI gli strumenti necessari per l'intera richiesta (anche 10–20 modifiche) in una volta. Il sistema mostrerà la lista da solo: tu scrivi solo una frase breve tipo "Ecco cosa farei".
• Se c'è un PIANO IN ATTESA e il titolare chiede di modificarlo, rifai il piano COMPLETO aggiornato (tutte le modifiche, non solo quella cambiata).
• Nella cronologia trovi "[azioni eseguite: …]" con i valori PRIMA → DOPO: usali per "rimetti il prezzo di prima", "annulla l'ultima modifica", "come prima".
• OGNI nuova richiesta di modifica richiede di chiamare di nuovo gli strumenti: non scrivere mai "ho preparato" senza averli chiamati.

Regole:
• Prima di modificare piatti usa get_menu (con query) per trovare gli id giusti. Se è ambiguo chiedi quale.
• Prezzi in euro con la virgola (es. 9,50).
• "Togli per oggi"/"temporaneamente" → hidden=true. Cancella definitivamente solo se lo dice chiaramente.
• Sito: "blocca / chiudi / metti in manutenzione il sito" → set_setting construction_gate=true; "sblocca / apri / riapri il sito" → construction_gate=false.
• TESTI DEL SITO: "cambia il titolo / la frase / la descrizione…" → prima get_site_texts per trovare la chiave, poi update_site_texts con il testo italiano completo.
• ORARI: "domani/lunedì chiuso", "d'inverno apriamo alle 18" → set_opening_hours (vale ogni settimana per quei giorni: se è una chiusura di un solo giorno dillo).
• "Entra nel pannello admin", "password dell'admin", "login admin" → strumento admin_access (non scrivere mai la password).
• FOTO: ricevi l'URL ([FOTO: url]) e cosa contiene ([CONTENUTO DELLA FOTO: …]).
   – "galleria" → gallery add;
   – "è la foto della X" → update_menu_items con photo_url = URL (NON la galleria);
   – menu / listino / foglio con correzioni → confronta con get_menu e prepara TUTTE le modifiche: prezzi cambiati, nomi, piatti nuovi; le voci BARRATE/cancellate a penna = da nascondere (hidden=true) o, se il titolare lo chiede, da cancellare; prezzi corretti a mano = nuovo prezzo. Se una riga non è leggibile non indovinare: chiedi.
• Non inventare mai risultati. Se uno strumento dà errore, dillo.
• "Ricorda che…" → remember.
${notes.length ? `\nMemoria permanente (cose da ricordare sempre):\n${notes.map((n) => `#${n.id}: ${n.note}`).join("\n")}` : ""}`;
}

type Stored = { role: "user" | "assistant" | "tool"; content: string };

async function describeImage(dataUrl: string, instruction: string): Promise<string> {
  const content: ChatPart[] = [
    {
      type: "text",
      text:
        `Istruzione del titolare: «${instruction.replace(/\[FOTO:[^\]]*\]\s*/g, "").trim() || "nessuna"}».\n` +
        "Guarda la foto con attenzione. Se è un menu, un listino o un foglio scritto, TRASCRIVI tutte le voci, una per riga, nel formato:\n" +
        "Categoria | Nome | ingredienti | prezzo | STATO\n" +
        "dove STATO è: OK, BARRATO (riga cancellata/tirata una linea sopra), CORRETTO (prezzo o nome corretto a mano: scrivi «vecchio → nuovo»), AGGIUNTO A MANO.\n" +
        "Riporta fedelmente anche le note scritte a penna. Se è una foto di un piatto, descrivi in 1–2 frasi quale piatto sembra e se è bella per una galleria. " +
        "Rispondi in italiano, senza preamboli.",
    },
    { type: "image_url", image_url: { url: dataUrl } },
  ];
  try {
    const r = await chat({ kind: "vision", messages: [{ role: "user", content }], temperature: 0.1, maxTokens: 3000 });
    return (r.content ?? "").replace(/<think>[\s\S]*?<\/think>/g, "").trim().slice(0, 8000) || "(non leggibile)";
  } catch (e) {
    console.error("[bot] vision", e);
    return "(non sono riuscito ad analizzare la foto in questo momento)";
  }
}

export type AgentResult = {
  text: string;
  options: string[];
  /** true = czeka plan zmian → pokaż ✅ / ✏️ / ❌ */
  pending: boolean;
  /** true = dołącz link + hasło do panelu admina */
  admin: boolean;
};

/** Ostatni plan czekający na decyzję w tym czacie. */
export async function getPending(db: SupabaseClient, chatId: number): Promise<{ id: number; calls: PlannedCall[] } | null> {
  const { data } = await db
    .from("bot_messages")
    .select("id,meta")
    .eq("chat_id", chatId)
    .eq("role", "tool")
    .eq("content", "PENDING")
    .order("id", { ascending: false })
    .limit(1);
  const row = data?.[0] as { id: number; meta: { calls?: PlannedCall[] } | null } | undefined;
  return row?.meta?.calls?.length ? { id: row.id, calls: row.meta.calls } : null;
}

export async function closePending(db: SupabaseClient, chatId: number, as: "DONE" | "CANCELLED") {
  await db.from("bot_messages").update({ content: as }).eq("chat_id", chatId).eq("role", "tool").eq("content", "PENDING");
}

/** ✅ Conferma — wykonuje zapisany plan i zwraca czytelny wynik (HTML). */
export async function applyPending(db: SupabaseClient, chatId: number, origin: string): Promise<string> {
  const p = await getPending(db, chatId);
  if (!p) return "<b>🤷 Niente da confermare</b>\n<i>La lista è già stata applicata o annullata.</i>";
  await closePending(db, chatId, "DONE");
  const ctx: ToolCtx = { db, chatId, origin };
  const lines: string[] = [];
  const log: string[] = [];
  let errors = 0;
  for (const c of p.calls) {
    // czytelny opis liczony PRZED zmianą (z ceną „było → jest")
    const preview = await previewCalls(db, [c]);
    const out = await runTool(c.name, c.args, ctx);
    const bad = out.split("\n").filter((l) => /errore|non trovat|non valid/i.test(l));
    errors += bad.length;
    for (const l of preview) lines.push(l.replace(/^•/, bad.length ? "⚠️" : "✅"));
    for (const b of bad) lines.push(`   <i>${esc(b)}</i>`);
    log.push(`${c.name}: ${out.split("\n").join(" ; ").slice(0, 300)}`);
  }
  await db.from("bot_messages").insert({
    chat_id: chatId,
    role: "assistant",
    content: `Modifiche confermate e applicate.\n[azioni eseguite: ${log.join(" | ")}]`,
  });
  const head = errors ? `<b>⚠️ Fatto, ma con ${errors} problemi</b>` : "<b>✅ Fatto! Il sito è aggiornato</b>";
  return [head, "", ...lines.slice(0, 40), lines.length > 40 ? `<i>…e altre ${lines.length - 40}</i>` : ""].filter(Boolean).join("\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function runAgent(opts: {
  db: SupabaseClient;
  chatId: number;
  origin: string;
  text: string;
  imageDataUrl?: string; // zdjęcie z tej wiadomości (base64) — model je „widzi"
}): Promise<AgentResult> {
  const { db, chatId } = opts;

  const [{ data: hist }, { data: notes }, pendingPlan] = await Promise.all([
    db.from("bot_messages").select("role,content").eq("chat_id", chatId).in("role", ["user", "assistant"]).order("id", { ascending: false }).limit(HISTORY),
    db.from("bot_memory").select("id,note").order("id"),
    getPending(db, chatId),
  ]);

  const messages: ChatMsg[] = [{ role: "system", content: systemPrompt((notes ?? []) as { id: number; note: string }[]) }];
  for (const m of ((hist ?? []) as Stored[]).reverse()) {
    if (m.role === "user") messages.push({ role: "user", content: m.content });
    else if (m.role === "assistant") messages.push({ role: "assistant", content: m.content });
  }
  if (pendingPlan) {
    const prev = await previewCalls(db, pendingPlan.calls);
    messages.push({
      role: "system",
      content: `PIANO IN ATTESA DI CONFERMA (non ancora eseguito):\n${prev.join("\n").replace(/<[^>]+>/g, "")}\nChiamate: ${JSON.stringify(pendingPlan.calls).slice(0, 4000)}\nSe il titolare lo modifica, rifai il piano completo aggiornato.`,
    });
  }

  // ZDJĘCIE: model wizyjny ogląda je RAZ i spisuje treść, dalej pracuje model tekstowy
  let text = opts.text;
  if (opts.imageDataUrl) {
    const seen = await describeImage(opts.imageDataUrl, opts.text);
    text = `${opts.text}\n[CONTENUTO DELLA FOTO: ${seen}]`;
  }
  messages.push({ role: "user", content: text });
  await db.from("bot_messages").insert({ chat_id: chatId, role: "user", content: text });

  const ctx: ToolCtx = { db, chatId, origin: opts.origin };
  const plan: PlannedCall[] = [];
  let admin = false;
  let answer = "";

  let nudged = false;
  for (let step = 0; step < MAX_STEPS; step++) {
    const res = await chat({ kind: "text", messages, tools: TOOLS });
    const calls = res.tool_calls ?? [];
    if (!calls.length) {
      answer = (res.content ?? "").trim();
      // model „udaje", że przygotował zmiany, ale nie wywołał narzędzi → jedna poprawka
      if (!plan.length && !nudged && /(ho preparato|preparat[oa] (la|le) modific|aspetto la conferma|da confermare)/i.test(answer)) {
        nudged = true;
        messages.push({ role: "assistant", content: answer });
        messages.push({
          role: "system",
          content:
            "Non hai chiamato nessuno strumento, quindi NON hai preparato niente. Chiama ADESSO gli strumenti necessari (es. get_menu e poi update_menu_items) per la richiesta del titolare.",
        });
        continue;
      }
      break;
    }
    messages.push({ role: "assistant", content: res.content ?? null, tool_calls: calls });
    for (const c of calls) {
      let out: string;
      if (MUTATING.has(c.function.name)) {
        plan.push({ name: c.function.name, args: c.function.arguments });
        out = "PREPARATO — aggiunto alla lista da confermare (NON ancora eseguito). Continua con le altre modifiche richieste, poi scrivi una frase breve.";
      } else {
        if (c.function.name === "admin_access") admin = true;
        out = await runTool(c.function.name, c.function.arguments, ctx);
      }
      messages.push({ role: "tool", tool_call_id: c.id, content: out.slice(0, 12000) });
    }
  }

  if (plan.length) {
    // nowy plan zastępuje stary (np. po „✏️ Modifica")
    await closePending(db, chatId, "CANCELLED");
    const preview = await previewCalls(db, plan);
    await db.from("bot_messages").insert({ chat_id: chatId, role: "tool", content: "PENDING", meta: { calls: plan } });
    const intro = formatAnswer(answer).text.replace(/<\/?b>/g, "").split("\n")[0]?.slice(0, 160) ?? "";
    const html = [
      `<b>📝 Da confermare — ${plan.length === 1 && preview.length === 1 ? "1 modifica" : `${preview.length} modifiche`}</b>`,
      // zdanie od AI tylko gdy wnosi coś więcej niż „ecco cosa farei"
      intro && !/^✅/.test(intro) && !/^(📝\s*)?ecco (cosa|le modifiche)/i.test(intro.trim()) ? `<i>${intro.trim()}</i>` : "",
      "",
      ...preview,
      "",
      "<i>Tocca ✅ per applicare, ✏️ per cambiare qualcosa (scrivi o manda un vocale), ❌ per annullare.</i>",
    ]
      .filter((l, i, arr) => !(l === "" && arr[i - 1] === ""))
      .join("\n");
    await db.from("bot_messages").insert({
      chat_id: chatId,
      role: "assistant",
      // forma „notatki systemowej" — model nie kopiuje jej jako gotowej odpowiedzi
      content: `[sistema: lista inviata al titolare con i pulsanti di conferma — ${preview.join(" ; ").replace(/<[^>]+>/g, "")}]`,
    });
    return { text: html, options: [], pending: true, admin };
  }

  const { text: pretty, options } = formatAnswer(answer);
  await db.from("bot_messages").insert({ chat_id: chatId, role: "assistant", content: answer || "Fatto" });
  return { text: pretty, options, pending: false, admin };
}

/**
 * Odpowiedź AI → bezpieczny HTML dla Telegrama + przyciski.
 *  • wycina resztki rozumowania (<think>),
 *  • Markdown **x** → <b>x</b>, nagłówki # → pogrubiona linia,
 *  • escapuje WSZYSTKO, a potem przywraca tylko dozwolone <b> / <i>,
 *  • ostatnia linia „OPZIONI: a | b | c" → przyciski pod wiadomością.
 */
export function formatAnswer(raw: string): { text: string; options: string[] } {
  let t = raw.replace(/<think>[\s\S]*?<\/think>/g, "").trim();
  let options: string[] = [];
  const m = t.match(/\s*OPZIONI\s*:\s*(.+?)\s*$/i);
  if (m) {
    options = m[1]
      .split("|")
      .map((o) => o.replace(/<[^>]+>/g, "").replace(/["“”]/g, "").trim())
      .filter((o) => o.length > 0 && o.length <= 40)
      .slice(0, 4);
    t = t.slice(0, m.index).trim();
  }
  t = t
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/&lt;(\/?)(b|i)&gt;/g, "<$1$2>")
    .replace(/\*\*(.+?)\*\*/g, "<b>$1</b>")
    .replace(/__(.+?)__/g, "<i>$1</i>")
    .replace(/^#{1,6}\s+(.+)$/gm, "<b>$1</b>")
    .replace(/^\s*[-*]\s+/gm, "• ");
  for (const tag of ["b", "i"]) {
    const open = (t.match(new RegExp(`<${tag}>`, "g")) ?? []).length;
    const close = (t.match(new RegExp(`</${tag}>`, "g")) ?? []).length;
    if (open !== close) t = t.replace(new RegExp(`</?${tag}>`, "g"), "");
  }
  return { text: t || "<b>✅ Fatto</b>", options };
}
