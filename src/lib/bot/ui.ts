import "server-only";
import { randomBytes } from "node:crypto";
import { adminClient } from "@/lib/adminServer";
import type { SupabaseClient } from "@supabase/supabase-js";
import { esc, type InlineButton, type Markup } from "./telegram";
import { FLAGS, type FlagKey } from "./tools";

/**
 * Gotowe „ekrany" bota — szybkie, bez AI (zero czekania i zero limitu tokenów):
 *  • klawiatura główna (stałe przyciski pod polem wpisywania),
 *  • panel przełączników (dotknij = włącz/wyłącz, wiadomość odświeża się w miejscu),
 *  • menu po kategoriach (ceny, ukryte dania),
 *  • nowe wiadomości i opinie.
 * callback_data zaczynające się od „bot:" obsługuje nasz webhook; wszystkie
 * inne (accetta_…, pronto_… z zamówień) idą dalej do Make.
 */

/** Teksty przycisków klawiatury głównej — webhook rozpoznaje je 1:1. */
export const KB = {
  report: "📊 Report di oggi",
  switches: "⚙️ Interruttori",
  messages: "💬 Messaggi",
  reviews: "⭐ Recensioni",
  menu: "🍕 Menu e prezzi",
  orders: "🧾 Ordini di oggi",
  help: "❓ Cosa posso chiedere",
  examples: "💡 Comandi rapidi",
  admin: "🔐 Pannello admin",
} as const;

export const mainKeyboard: Markup = {
  keyboard: [
    [{ text: KB.report }, { text: KB.orders }],
    [{ text: KB.switches }, { text: KB.menu }],
    [{ text: KB.messages }, { text: KB.reviews }],
    [{ text: KB.examples }, { text: KB.admin }],
    [{ text: KB.help }],
  ],
  resize_keyboard: true,
  is_persistent: true,
  input_field_placeholder: "Scrivi o manda un vocale / una foto…",
};

/** Krótkie etykiety przełączników (z ikoną). */
const LABEL: Record<FlagKey, string> = {
  ordering_enabled: "🛵 Ordini online",
  gallery_enabled: "🖼 Galleria foto",
  reports_enabled: "📊 Report serale",
  notifications_enabled: "🔔 Notifiche",
  construction_gate: "🚧 Sito chiuso (password)",
};
/** Przełączniki domyślnie WŁĄCZONE, gdy brak wpisu w bazie. */
const DEFAULT_ON = new Set<FlagKey>(["reports_enabled", "notifications_enabled"]);

export async function readSwitches(db: SupabaseClient): Promise<Record<FlagKey, boolean>> {
  const { data } = await db.from("site_settings").select("key,value");
  const m = new Map((data ?? []).map((r) => [r.key as string, r.value as unknown]));
  const out = {} as Record<FlagKey, boolean>;
  for (const k of Object.keys(FLAGS) as FlagKey[]) {
    const v = m.get(k);
    out[k] = v === undefined ? DEFAULT_ON.has(k) : v === true;
  }
  return out;
}

export async function switchesPanel(db: SupabaseClient): Promise<{ text: string; markup: Markup }> {
  const s = await readSwitches(db);
  const keys = Object.keys(FLAGS) as FlagKey[];
  const rows: InlineButton[][] = keys.map((k) => [
    { text: `${s[k] ? "🟢" : "⚪️"} ${LABEL[k]} — ${s[k] ? "ON" : "OFF"}`, callback_data: `bot:t:${k}` },
  ]);
  rows.push([{ text: "🔄 Aggiorna", callback_data: "bot:p:switches" }]);
  const siteOpen = !s.construction_gate;
  const text = [
    "<b>⚙️ Interruttori del sito</b>",
    "",
    `Sito: ${siteOpen ? "<b>🟢 aperto al pubblico</b>" : "<b>🚧 chiuso con password</b>"}`,
    "Tocca un pulsante per accendere/spegnere.",
    "<i>Le modifiche sono subito visibili su spabinext.com.</i>",
  ].join("\n");
  return { text, markup: { inline_keyboard: rows } };
}

export async function toggleSwitch(db: SupabaseClient, key: string): Promise<string | null> {
  if (!(key in FLAGS)) return null;
  const s = await readSwitches(db);
  const next = !s[key as FlagKey];
  await db.from("site_settings").upsert({ key, value: next, updated_at: new Date().toISOString() });
  return `${LABEL[key as FlagKey]}: ${next ? "ON" : "OFF"}`;
}

export async function categoriesPanel(db: SupabaseClient): Promise<{ text: string; markup: Markup }> {
  const { data } = await db.from("menu_categories").select("id,title").order("sort");
  const cats = (data ?? []) as { id: string; title: string }[];
  const rows: InlineButton[][] = [];
  for (let i = 0; i < cats.length; i += 2) {
    rows.push(cats.slice(i, i + 2).map((c) => ({ text: c.title.slice(0, 30), callback_data: `bot:c:${c.id}`.slice(0, 64) })));
  }
  return {
    text: "<b>🍕 Menu e prezzi</b>\n\nScegli una categoria.\n<i>Per cambiare qualcosa scrivimi, es. «Diavola 9,50» oppure «togli la Capricciosa per oggi».</i>",
    markup: { inline_keyboard: rows },
  };
}

export async function categoryView(db: SupabaseClient, catId: string): Promise<{ text: string; markup: Markup }> {
  const [{ data: cat }, { data: items }] = await Promise.all([
    db.from("menu_categories").select("title").eq("id", catId).limit(1),
    db.from("menu_items").select("id,name,price,hidden,photo_url").eq("category_id", catId).order("sort"),
  ]);
  const list = (items ?? []) as { id: number; name: string; price: string | null; hidden?: boolean; photo_url?: string | null }[];
  const lines = list.map(
    (i) => `${i.hidden ? "🙈 <s>" : "• "}${esc(i.name)}${i.hidden ? "</s>" : ""} — <b>${esc(i.price ?? "?")} €</b>${i.photo_url ? " 📷" : ""}`
  );
  return {
    text: [`<b>🍕 ${esc(cat?.[0]?.title ?? catId)}</b>`, "", ...(lines.length ? lines : ["<i>Nessun piatto.</i>"]), "", "<i>🙈 = nascosto dal sito · 📷 = ha la foto</i>"].join("\n"),
    markup: { inline_keyboard: [[{ text: "⬅️ Categorie", callback_data: "bot:p:menu" }]] },
  };
}

export async function messagesView(db: SupabaseClient): Promise<{ text: string; markup?: Markup }> {
  const [{ data: msgs }, { data: convs }] = await Promise.all([
    db.from("messages").select("id,name,phone,body,read,created_at").order("created_at", { ascending: false }).limit(5),
    db.from("conversations").select("email,customer_name,unread").gt("unread", 0).order("last_message_at", { ascending: false }).limit(5),
  ]);
  const out: string[] = ["<b>💬 Messaggi</b>", ""];
  const ms = (msgs ?? []) as { id: number; name: string | null; phone: string | null; body: string; read: boolean; created_at: string }[];
  if (!ms.length) out.push("<i>Nessun messaggio dal sito.</i>");
  for (const m of ms) {
    const when = new Date(m.created_at).toLocaleString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
    const first = m.body.split("\n").filter(Boolean).slice(0, 2).join(" · ");
    out.push(`${m.read ? "▫️" : "🆕"} <b>${esc(m.name ?? "Anonimo")}</b> ${m.phone ? esc(m.phone) : ""} <i>${when}</i>`, `   ${esc(first.slice(0, 220))}`);
  }
  const cs = (convs ?? []) as { email: string; customer_name: string | null; unread: number }[];
  if (cs.length) {
    out.push("", "<b>📧 Chat e-mail da leggere</b>");
    for (const c of cs) out.push(`🆕 ${esc(c.customer_name ?? c.email)} — ${c.unread} nuovi`);
  }
  const unread = ms.filter((m) => !m.read).map((m) => m.id);
  const rows: InlineButton[][] = [];
  if (unread.length) rows.push([{ text: `✔️ Segna ${unread.length} come letti`, callback_data: "bot:r:read" }]);
  if (cs.length) rows.push([{ text: "📖 Leggi le chat", callback_data: "bot:s:Leggimi le chat e-mail con messaggi non letti" }]);
  return { text: out.join("\n"), markup: rows.length ? { inline_keyboard: rows } : undefined };
}

export async function reviewsView(db: SupabaseClient): Promise<{ text: string; markup?: Markup }> {
  const { data } = await db.from("reviews").select("id,author,rating,body,approved").order("created_at", { ascending: false }).limit(5);
  const rs = (data ?? []) as { id: number; author: string; rating: number; body: string; approved: boolean }[];
  const out = ["<b>⭐ Ultime recensioni</b>", ""];
  if (!rs.length) out.push("<i>Nessuna recensione.</i>");
  for (const r of rs) {
    out.push(`<b>#${r.id}</b> ${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)} ${esc(r.author)}${r.approved ? "" : " <i>(nascosta)</i>"}`, `   «${esc(r.body.slice(0, 200))}»`);
  }
  const rows: InlineButton[][] = rs.slice(0, 5).map((r) => [
    { text: `${r.approved ? "🙈 Nascondi" : "👁 Mostra"} #${r.id}`, callback_data: `bot:v:${r.approved ? "h" : "s"}:${r.id}` },
  ]);
  return { text: out.join("\n"), markup: rows.length ? { inline_keyboard: rows } : undefined };
}

export const HELP = [
  "<b>👋 Ciao! Sono Spabi, l'assistente del sito</b>",
  "",
  "Usa i pulsanti qui sotto oppure scrivimi normalmente — anche con un <b>vocale</b> 🎤. Esempi:",
  "• <i>La Diavola costa 9,50 e la Margherita 7</i>",
  "• <i>Togli la Capricciosa per oggi</i> / <i>Rimetti la Capricciosa</i>",
  "• <i>Aggiungi la pizza Gallura: pomodoro, mozzarella, salsiccia sarda, 11 euro</i>",
  "• <i>Chiudi le prenotazioni dei tavoli</i> / <i>Blocca il sito</i>",
  "• <i>Lunedì siamo chiusi</i> / <i>D'estate la cena finisce alle 23:30</i>",
  "• <i>Cambia il titolo «Benvenuti» in «Benvenuti a casa nostra»</i>",
  "• <i>Rispondi a mario@… che il tavolo è confermato</i>",
  "• 📷 Una <b>foto</b>: ti chiedo se metterla in galleria, usarla per un piatto o leggerci il menu.",
  "",
  "Puoi chiedere più cose in un solo messaggio. Tutto cambia sul sito <b>in tempo reale</b>.",
].join("\n");

/** Przyciski z propozycjami AI („OPZIONI: …") → callback „bot:s:<tekst>". */
export function optionsMarkup(options: string[]): Markup | undefined {
  if (!options.length) return undefined;
  const fit = (s: string) => {
    let t = s;
    while (new TextEncoder().encode(`bot:s:${t}`).length > 64) t = t.slice(0, -1);
    return t;
  };
  const btn = (o: string) => ({ text: o, callback_data: `bot:s:${fit(o)}` });
  const rows: InlineButton[][] = [];
  for (let i = 0; i < options.length; i += 2) rows.push(options.slice(i, i + 2).map(btn));
  return { inline_keyboard: rows };
}

/** Przyciski pod zdjęciem bez podpisu. */
export function photoMarkup(uploadId: number): Markup {
  return {
    inline_keyboard: [
      [{ text: "🖼 Metti in galleria", callback_data: `bot:f:g:${uploadId}` }],
      [{ text: "🍕 È la foto di un piatto", callback_data: `bot:f:d:${uploadId}` }],
      [{ text: "📋 Leggi il menu e aggiorna", callback_data: `bot:f:m:${uploadId}` }],
    ],
  };
}

/** Gotowe komendy do kliknięcia — każda idzie do AI tak, jakby ją napisać. */
const EXAMPLES: [string, string][] = [
  ["🔒 Blocca il sito", "Blocca il sito"],
  ["🔓 Sblocca il sito", "Sblocca il sito"],
  ["🪑 Chiudi prenotazioni", "Chiudi le prenotazioni dei tavoli"],
  ["🪑 Apri prenotazioni", "Apri le prenotazioni dei tavoli"],
  ["🛵 Accendi ordini online", "Accendi gli ordini online"],
  ["🛵 Spegni ordini online", "Spegni gli ordini online"],
  ["🙈 Piatti nascosti", "Quali piatti sono nascosti dal sito?"],
  ["👁 Rimetti tutti i piatti", "Rimetti visibili tutti i piatti nascosti"],
  ["🍕 Prezzi delle pizze", "Mostrami i prezzi di tutte le pizze"],
  ["📈 +0,50 € pizze speciali", "Aumenta di 0,50 euro tutte le pizze speciali"],
  ["⭐ Recensioni negative", "Ci sono recensioni con 3 stelle o meno?"],
  ["↩️ Annulla ultima modifica", "Annulla l'ultima modifica, rimetti i valori di prima"],
];

const NL = String.fromCharCode(10);

export function examplesPanel(): { text: string; markup: Markup } {
  const rows: InlineButton[][] = [];
  for (let i = 0; i < EXAMPLES.length; i += 2) {
    rows.push(EXAMPLES.slice(i, i + 2).map(([label, cmd]) => ({ text: label, callback_data: `bot:s:${cmd}`.slice(0, 64) })));
  }
  return {
    text: [
      "<b>💡 Comandi rapidi</b>",
      "",
      "Tocca un pulsante: lo eseguo come se l'avessi scritto tu.",
      "Ogni modifica ti chiede prima la <b>✅ conferma</b>.",
      "",
      "<i>Puoi anche dirmelo a voce 🎤, pure tante cose insieme.</i>",
    ].join(NL),
    markup: { inline_keyboard: rows },
  };
}

/** Wejście do panelu jednym dotknięciem: link działa raz i tylko przez 10 minut, hasło nigdy nie trafia do czatu. */
export async function adminPanel(origin: string): Promise<{ text: string; markup: Markup }> {
  const host = process.env.VERCEL_PROJECT_PRODUCTION_URL && !/localhost|127\./.test(origin) ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : origin;
  const db = adminClient();
  const token = randomBytes(24).toString("base64url");
  const { error } = db ? await db.from("admin_links").insert({ token, expires_at: new Date(Date.now() + 10 * 60_000).toISOString() }) : { error: true };
  const url = `${host}/admin${error ? "" : `?k=${token}`}`;
  return {
    text: ["<b>🔐 Pannello</b>", "", error ? "Entra con la tua password." : "Tocca e sei dentro, senza password.", error ? "" : "<i>Il link vale una volta sola, per 10 minuti.</i>"].filter(Boolean).join(NL),
    markup: { inline_keyboard: [[{ text: "Apri il pannello", url }]] },
  };
}

/** Przyciski pod planem zmian. */
export const confirmMarkup: Markup = {
  inline_keyboard: [
    [{ text: "✅ Conferma", callback_data: "bot:k:y" }],
    [
      { text: "✏️ Modifica", callback_data: "bot:k:m" },
      { text: "❌ Annulla", callback_data: "bot:k:n" },
    ],
  ],
};
