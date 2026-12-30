import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminPassword } from "@/lib/adminServer";
import { ING } from "@/lib/ingredients";
import type { ToolDef } from "./groq";
import {
  ALL_TEXTS, COLOR_KEYS, DEFAULT_COLORS, DEFAULT_HOURS, DEFAULT_INFO, IMAGE_KEYS, SECTIONS, textOf,
  type ColorKey, type ImageKey, type Info, type Range, type SectionId,
} from "@/content/model";
import { GROUPS } from "@/content/registry";
import { autoPhoto } from "@/lib/autoPhoto";
import { patchContent, readContent, translateAll, undoContent } from "@/lib/contentStore";
import { isTopic, TOPICS } from "@/lib/mail";
import { sendNews } from "@/lib/newsletter";
import { buildReport, cleanReport, dayRange, orderTotal, readReport, summary, type OrderRow } from "@/lib/report";
import { guestLines, replyGuest } from "@/lib/people";

/**
 * NARZĘDZIA asystenta — wszystko, co bot może zrobić na stronie.
 * Każde narzędzie zwraca krótki tekst/JSON dla modelu (co się udało, co nie).
 * Zapis kluczem service_role; strona widzi zmiany od razu (Supabase Realtime).
 */

export type ToolCtx = {
  db: SupabaseClient;
  chatId: number;
  origin: string; // https://spabinext.com — do wołania istniejących endpointów
};

export const FLAGS = {
  ordering_enabled: "Ordina & Ritira (ordini online)",
  construction_gate: "Pagina 'sito in costruzione' con password (true = sito CHIUSO al pubblico)",
  gallery_enabled: "Galleria foto nella home",
  reports_enabled: "Report serale automatico su Telegram",
  notifications_enabled: "Notifiche del bot (recensioni, ecc.)",
} as const;
export type FlagKey = keyof typeof FLAGS;

const str = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());

/** „9.5" / "9,50 €" / 9 → „9,50" (format karty). */
export function normPrice(v: unknown): string | null {
  const s = str(v).replace(/€/g, "").replace(/\s/g, "");
  if (!s) return null;
  const n = Number(s.replace(",", "."));
  if (!Number.isFinite(n) || n < 0 || n > 9999) return null;
  return n.toFixed(2).replace(".", ",");
}

/** Składniki: znane tokeny (tłumaczone na 6 języków) albo zwykły tekst po włosku. */
export function normIng(v: unknown): string[] | null {
  const list = Array.isArray(v) ? v : typeof v === "string" ? v.split(/,|\n/) : null;
  if (!list) return null;
  return list
    .map((x) => str(x).toLowerCase())
    .filter(Boolean)
    .map((x) => {
      const slug = x.normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      return ING[slug] ? slug : x;
    });
}

const slugify = (s: string) =>
  s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const isPizzaCat = (c: string) => c.startsWith("pizze") || c === "calzoni";

export type Item = {
  id: number; category_id: string; name: string; ing: string[] | null; price: string | null;
  note: string | null; slug: string | null; hidden?: boolean | null; photo_url?: string | null; sort: number; tag?: string | null; old_price?: string | null;
};

const itemLine = (i: Item) =>
  `#${i.id} [${i.category_id}] ${i.name} — € ${i.price ?? "?"}${i.hidden ? " (NASCOSTO)" : ""}` +
  `${i.ing?.length ? ` · ${i.ing.join(", ")}` : ""}${i.note ? ` · nota: ${i.note}` : ""}${i.tag === "new" ? " · NOVITÀ" : i.tag === "offer" ? ` · OFFERTA${i.old_price ? ` (prima ${i.old_price})` : ""}` : ""}${i.photo_url ? " · 📷" : ""}`;

/** „Diavola: prezzo 9,00 → 9,50 · nascosto: no → sì" — co dokładnie się zmieniło. */
function diffLine(before: Item | undefined, after: Item): string {
  if (!before) return itemLine(after);
  const ch: string[] = [];
  if (before.name !== after.name) ch.push(`nome «${before.name}» → «${after.name}»`);
  if (before.price !== after.price) ch.push(`prezzo ${before.price ?? "?"} → ${after.price ?? "?"}`);
  if ((before.ing ?? []).join(",") !== (after.ing ?? []).join(",")) ch.push(`ingredienti [${(before.ing ?? []).join(", ")}] → [${(after.ing ?? []).join(", ")}]`);
  if ((before.note ?? "") !== (after.note ?? "")) ch.push(`nota «${before.note ?? ""}» → «${after.note ?? ""}»`);
  if (Boolean(before.hidden) !== Boolean(after.hidden)) ch.push(after.hidden ? "nascosto dal sito" : "di nuovo visibile");
  if ((before.tag ?? "") !== (after.tag ?? "")) ch.push(after.tag === "new" ? "segnato come novità" : after.tag === "offer" ? "segnato come offerta" : "tolto dalle novità/offerte");
  if (before.category_id !== after.category_id) ch.push(`categoria ${before.category_id} → ${after.category_id}`);
  if ((before.photo_url ?? "") !== (after.photo_url ?? "")) ch.push("foto aggiornata");
  return `#${after.id} ${after.name}: ${ch.length ? ch.join(" · ") : "nessun cambiamento"}`;
}

export const DAYS_IT = ["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"];
export const SECTION_IT: Record<string, string> = { story: "Benvenuti", photos: "Foto dei piatti", hunger: "Quanta fame hai?", menu: "Menù", where: "Dove siamo", contact: "Contatti", news: "Newsletter", chat: "Assistente AI per gli ospiti", tips: "Nuvolette con i consigli", cta: "Pulsante in basso" };

/** „9", „9.30", „09:30" → „09:30". null = zły zapis, [] = zamknięte. */
export function normRanges(v: unknown): Range[] | null {
  if (!Array.isArray(v)) return null;
  const hm = (x: unknown) => {
    const m = str(x).match(/^(\d{1,2})(?:[:.](\d{2}))?$/);
    if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null;
    return `${m[1].padStart(2, "0")}:${m[2] ?? "00"}`;
  };
  const out: Range[] = [];
  for (const r of v) {
    if (!Array.isArray(r) || r.length !== 2) return null;
    const x = hm(r[0]);
    const y = hm(r[1]);
    if (!x || !y || x >= y) return null;
    out.push([x, y]);
  }
  return out;
}

/** „kategoria/nazwa": tak strona rozpoznaje danie, do którego prowadzi baner. */
async function dishKey(db: SupabaseClient, id: number) {
  const { data } = await db.from("menu_items").select("category_id,name").eq("id", id).limit(1);
  return data?.[0] ? `${data[0].category_id}/${data[0].name}` : null;
}

async function readFlags(db: SupabaseClient) {
  const { data } = await db.from("site_settings").select("key,value");
  return new Map((data ?? []).map((r) => [r.key as string, r.value as unknown]));
}

async function setSetting(db: SupabaseClient, key: string, value: unknown) {
  const { error } = await db.from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() });
  return error ? `errore: ${error.message}` : "ok";
}

/** Woła istniejący endpoint strony (ta sama logika co panel /admin). */
async function internal(ctx: ToolCtx, path: string, body: unknown) {
  const r = await fetch(`${ctx.origin}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-admin-secret": adminPassword() },
    body: JSON.stringify(body),
  });
  const j = (await r.json().catch(() => ({}))) as Record<string, unknown>;
  return r.ok && j.ok !== false ? "ok" : `errore: ${str(j.error) || r.status}`;
}

// ---------------------------------------------------------------------------
// Definicje narzędzi dla modelu (opisy po włosku — model i tak mówi po włosku)
// ---------------------------------------------------------------------------
const obj = (properties: Record<string, unknown>, required: string[] = []) => ({ type: "object", properties, required });
const T = (name: string, description: string, parameters: Record<string, unknown>): ToolDef => ({
  type: "function",
  function: { name, description, parameters },
});

const itemFields = {
  name: { type: "string" },
  price: { type: "string", description: "es. '9,50'" },
  ingredients: { type: "array", items: { type: "string" }, description: "ingredienti in italiano" },
  note: { type: "string", description: "nota breve, es. 'per due persone'. Stringa vuota = rimuovi" },
  category_id: { type: "string" },
  hidden: { type: "boolean", description: "true = nascondi dal sito senza cancellare" },
  tag: { type: "string", enum: ["new", "offer", "none"], description: "new = novità, offer = offerta/occasione, none = togli il segno" },
  old_price: { type: "string", description: "prezzo di prima, sbarrato sul sito, solo per le offerte" },
  photo_url: { type: "string", description: "URL della foto del piatto: usalo quando l'utente dice che la foto caricata è di questo piatto" },
};

export const TOOLS: ToolDef[] = [
  T("get_menu", "Cerca nel menu del sito. Senza parametri restituisce tutto il menu (id, categoria, nome, prezzo, ingredienti). Usalo SEMPRE prima di modificare per conoscere gli id.",
    obj({ query: { type: "string", description: "parte del nome o ingrediente" }, category_id: { type: "string" } })),
  T("list_categories", "Elenco delle categorie del menu (id e titolo).", obj({})),
  T("update_menu_items", "Modifica uno o PIÙ piatti in un colpo solo (prezzo, nome, ingredienti, nota, categoria, nascosto, foto). Passa solo i campi da cambiare.",
    obj({ updates: { type: "array", items: obj({ id: { type: "integer" }, ...itemFields }, ["id"]) } }, ["updates"])),
  T("add_menu_items", "Aggiunge uno o più piatti nuovi al menu.",
    obj({ items: { type: "array", items: obj({ ...itemFields }, ["name", "price", "category_id"]) } }, ["items"])),
  T("delete_menu_item", "Cancella DEFINITIVAMENTE un piatto. Usalo solo se l'utente dice chiaramente 'cancella/elimina'; per togliere temporaneamente usa hidden=true.",
    obj({ id: { type: "integer" } }, ["id"])),
  T("add_category", "Crea una nuova categoria del menu.",
    obj({ id: { type: "string", description: "slug, es. 'pizze-stagionali'" }, title: { type: "string" }, kicker: { type: "string" } }, ["title"])),
  T("set_banner", "Mostra (o toglie) il cartello con una novità in cima al sito, tradotto da solo in 6 lingue. Un solo cartello alla volta.",
    obj({ on: { type: "boolean" }, text: { type: "string", description: "testo breve in italiano, max 90 caratteri" }, dish_id: { type: "integer", description: "id del piatto a cui porta, se c'è" }, until: { type: "string", description: "ultimo giorno AAAA-MM-GG, facoltativo" } }, ["on"])),
  T("send_newsletter", "Manda un'e-mail agli iscritti che hanno scelto quell'argomento, ognuno nella sua lingua.",
    obj({ title: { type: "string" }, text: { type: "string", description: "2-4 frasi" }, topic: { type: "string", enum: Object.keys(TOPICS) }, dish_id: { type: "integer" } }, ["title", "text", "topic"])),
  T("set_report", "Imposta il riepilogo automatico: acceso o spento, giorni, ora e contenuto.",
    obj({ on: { type: "boolean" }, days: { type: "array", items: { type: "integer" }, description: "0 domenica … 6 sabato" }, time: { type: "string", description: "HH:MM" }, parts: { type: "array", items: { type: "string", enum: ["visits", "chats", "messages", "orders", "news", "dishes"] } } })),
  T("guest_chats", "Conversazioni degli ospiti con l'assistente del sito. Senza chat = elenco, con chat = messaggi di quella conversazione.",
    obj({ chat: { type: "string" }, limit: { type: "integer" } })),
  T("reply_guest", "Risponde come locale nella chat del sito (tradotto nella lingua dell'ospite).",
    obj({ chat: { type: "string" }, text: { type: "string" } }, ["chat", "text"])),
  T("get_settings", "Stato attuale degli interruttori del sito e della galleria.", obj({})),
  T("set_setting", `Accende/spegne una funzione del sito. Chiavi: ${Object.entries(FLAGS).map(([k, v]) => `${k} = ${v}`).join("; ")}.`,
    obj({ key: { type: "string", enum: Object.keys(FLAGS) }, value: { type: "boolean" } }, ["key", "value"])),
  T("gallery", "Galleria foto della home: aggiungi/togli una foto (URL). Usalo SOLO se l'utente parla di 'galleria'. Se dice che la foto è di un piatto (es. 'questa è la bufalina') NON usare questo: usa update_menu_items con photo_url.",
    obj({ action: { type: "string", enum: ["add", "remove", "list"] }, url: { type: "string" } }, ["action"])),
  // ── testi, orari, colori e foto del sito ──
  T("get_site_texts", "Cerca i testi del sito (titoli, descrizione, pulsanti, frasi) e restituisce chiave + testo italiano attuale. Usalo SEMPRE prima di update_site_texts.",
    obj({ query: { type: "string", description: "parola contenuta nel testo o argomento (es. 'veranda', 'fame', 'benvenuti'). Vuoto = elenco delle chiavi" } })),
  T("update_site_texts", "Cambia uno o più testi del sito. Scrivi il testo completo in italiano: le altre 5 lingue si traducono da sole. Mantieni i segni [[azione|parola]] e {t} se ci sono.",
    obj({ updates: { type: "array", items: obj({ key: { type: "string" }, text: { type: "string" } }, ["key", "text"]) } }, ["updates"])),
  T("get_site_info", "Contatti, social, Wi-Fi, coperto, orari di apertura, colori e sezioni visibili.", obj({})),
  T("update_site_info", `Cambia un dato del locale. Campi: ${Object.keys(DEFAULT_INFO).join(", ")}. (street = via, city = CAP e città, mapsQuery = indirizzo per Google Maps, cover = coperto in euro, facebook/instagram = link https)`,
    obj({ field: { type: "string", enum: Object.keys(DEFAULT_INFO) }, value: { type: "string" } }, ["field", "value"])),
  T("set_opening_hours", "Imposta gli orari di apertura per uno o più giorni. days: 0 = domenica, 1 = lunedì … 6 = sabato. ranges vuoto = chiuso tutto il giorno.",
    obj({ days: { type: "array", items: { type: "integer" } }, ranges: { type: "array", items: { type: "array", items: { type: "string" } }, description: "es. [['12:00','14:30'],['19:00','22:45']]" } }, ["days", "ranges"])),
  T("set_site_section", "Mostra o nasconde una sezione della pagina: story = descrizione, hunger = 'Quanta fame hai?', menu, where = dove siamo, contact = contatti, photos = foto indicative dei piatti create al computer (le foto vere restano visibili).",
    obj({ section: { type: "string", enum: [...SECTIONS] }, visible: { type: "boolean" } }, ["section", "visible"])),
  T("set_site_color", "Cambia un colore del sito: red = rosso principale, pink = rosa, basil = verde, night = sfondo notte, amber = luci.",
    obj({ color: { type: "string", enum: [...COLOR_KEYS] }, hex: { type: "string", description: "es. #D5121E" } }, ["color", "hex"])),
  T("set_site_photo", "Usa una foto già caricata in un punto fisso del sito: entrance = foto dell'ingresso, facade = facciata in apertura, logo, logoNight, pizza1…pizza4 = pizze decorative.",
    obj({ slot: { type: "string", enum: [...IMAGE_KEYS] }, url: { type: "string" } }, ["slot", "url"])),
  T("undo_site_change", "Annulla l'ULTIMA modifica a testi, orari, colori, sezioni o foto del sito (non al menu).", obj({})),
  T("list_reviews", "Ultime recensioni (anche nascoste).", obj({ limit: { type: "integer" } })),
  T("update_review", "Modifica, nasconde/mostra o cancella una recensione.",
    obj({ id: { type: "integer" }, action: { type: "string", enum: ["edit", "hide", "show", "delete"] }, author: { type: "string" }, body: { type: "string" }, rating: { type: "integer" } }, ["id", "action"])),
  T("list_messages", "Ultimi messaggi e richieste tavolo arrivati dal modulo contatti del sito.",
    obj({ limit: { type: "integer" }, unread_only: { type: "boolean" } })),
  T("mark_messages_read", "Segna come letti i messaggi del modulo contatti.", obj({ ids: { type: "array", items: { type: "integer" } } }, ["ids"])),
  T("list_chats", "Conversazioni e-mail con i clienti (chat del pannello admin), con i non letti.", obj({ limit: { type: "integer" } })),
  T("read_chat", "Legge una conversazione con un cliente (per e-mail).", obj({ email: { type: "string" } }, ["email"])),
  T("reply_customer", "Risponde a un cliente per e-mail (scrivi in italiano, viene tradotto nella sua lingua automaticamente).",
    obj({ email: { type: "string" }, text: { type: "string" } }, ["email", "text"])),
  T("list_orders", "Ordini online di un giorno (default oggi).", obj({ day: { type: "string", description: "YYYY-MM-DD" }, status: { type: "string" } })),
  T("set_order_status", "Cambia lo stato di un ordine (avvisa anche il cliente).",
    obj({ code: { type: "string" }, status: { type: "string", enum: ["pending", "preparing", "ready", "done", "cancelled"] } }, ["code", "status"])),
  T("report", "Report del giorno: ordini, incasso, piatti più ordinati, tavoli, messaggi, recensioni.", obj({ day: { type: "string", description: "YYYY-MM-DD" } })),
  T("admin_access", "Quando il titolare chiede di entrare/accedere al pannello admin, il link o la password dell'admin: il sistema allega link, password e un pulsante. Tu NON scrivere la password.", obj({})),
  T("remember", "Salva un'informazione permanente da ricordare sempre (preferenze del titolare, regole, ecc.).", obj({ note: { type: "string" } }, ["note"])),
  T("forget", "Cancella una nota della memoria permanente.", obj({ id: { type: "integer" } }, ["id"])),
];

// ---------------------------------------------------------------------------
// Wykonanie narzędzi
// ---------------------------------------------------------------------------
export async function runTool(name: string, rawArgs: string, ctx: ToolCtx): Promise<string> {
  let a: Record<string, unknown> = {};
  try {
    a = rawArgs ? (JSON.parse(rawArgs) as Record<string, unknown>) : {};
  } catch {
    return "errore: argomenti JSON non validi";
  }
  const { db } = ctx;

  switch (name) {
    case "get_menu": {
      let q = db.from("menu_items").select("*").order("category_id").order("sort");
      if (a.category_id) q = q.eq("category_id", str(a.category_id));
      const { data, error } = await q;
      if (error) return `errore: ${error.message}`;
      let items = (data ?? []) as Item[];
      // „diavola capricciosa" → pasuje KAŻDE słowo z osobna (model lubi pytać o kilka naraz)
      const words = str(a.query).toLowerCase().split(/[\s,;]+/).filter((w) => w.length >= 3);
      if (words.length) {
        items = items.filter((i) => {
          const hay = `${i.name} ${(i.ing ?? []).join(" ")}`.toLowerCase();
          return words.some((w) => hay.includes(w));
        });
      }
      if (!items.length) return "nessun piatto trovato";
      // całe menu = ~150 pozycji → wersja skrócona (id, nazwa, cena), żeby
      // zmieścić się w darmowym limicie tokenów; szczegóły po zapytaniu o danie
      if (!words.length && !a.category_id) {
        const byCat = new Map<string, string[]>();
        for (const i of items) {
          const l = byCat.get(i.category_id) ?? [];
          l.push(`#${i.id} ${i.name} ${i.price ?? "?"}${i.hidden ? " (nascosto)" : ""}`);
          byCat.set(i.category_id, l);
        }
        return (
          [...byCat.entries()].map(([c, l]) => `[${c}] ${l.join(" | ")}`).join("\n") +
          "\n(per ingredienti e note cerca il piatto con query)"
        );
      }
      return items.map(itemLine).join("\n");
    }

    case "list_categories": {
      const { data } = await db.from("menu_categories").select("id,title,kicker").order("sort");
      return (data ?? []).map((c) => `${c.id} — ${c.title}${c.kicker ? ` (${c.kicker})` : ""}`).join("\n") || "nessuna categoria";
    }

    case "update_menu_items": {
      const ups = Array.isArray(a.updates) ? (a.updates as Record<string, unknown>[]) : [];
      const out: string[] = [];
      for (const u of ups) {
        const id = Number(u.id);
        const row: Record<string, unknown> = { updated_at: new Date().toISOString() };
        if (u.name !== undefined) row.name = str(u.name);
        if (u.price !== undefined) {
          const p = normPrice(u.price);
          if (!p) { out.push(`#${id}: prezzo non valido`); continue; }
          row.price = p;
        }
        if (u.ingredients !== undefined) row.ing = normIng(u.ingredients);
        if (u.note !== undefined) row.note = str(u.note) || null;
        if (u.category_id !== undefined) row.category_id = str(u.category_id);
        if (u.hidden !== undefined) row.hidden = Boolean(u.hidden);
        if (u.photo_url !== undefined) row.photo_url = str(u.photo_url) || null;
        if (u.tag !== undefined) {
          row.tag = u.tag === "new" || u.tag === "offer" ? u.tag : null;
          if (row.tag !== "offer") row.old_price = null;
        }
        if (u.old_price !== undefined) row.old_price = normPrice(u.old_price);
        // stan PRZED zmianą — trafia do historii, więc „rimetti il prezzo di prima" działa
        const { data: prev } = await db.from("menu_items").select("*").eq("id", id).limit(1);
        // okazja bez podanej starej ceny: przekreślona będzie ta, która była do tej pory
        const was = (prev?.[0] as Item | undefined)?.price;
        if (row.tag === "offer" && !row.old_price && row.price && was && was !== row.price) row.old_price = was;
        const { data, error } = await db.from("menu_items").update(row).eq("id", id).select("*");
        if (error) out.push(`#${id}: errore ${error.message}`);
        else if (!data?.length) out.push(`#${id}: non trovato`);
        else out.push(`OK ${diffLine(prev?.[0] as Item | undefined, data[0] as Item)}`);
      }
      return out.join("\n") || "nessuna modifica";
    }

    case "add_menu_items": {
      const items = Array.isArray(a.items) ? (a.items as Record<string, unknown>[]) : [];
      const out: string[] = [];
      for (const it of items) {
        const cat = str(it.category_id);
        const price = normPrice(it.price);
        const nameV = str(it.name);
        if (!nameV || !price || !cat) { out.push(`${nameV || "?"}: dati mancanti (nome, prezzo, categoria)`); continue; }
        const { data: last } = await db.from("menu_items").select("sort").eq("category_id", cat).order("sort", { ascending: false }).limit(1);
        let slug: string | null = null;
        if (isPizzaCat(cat)) {
          slug = slugify(nameV);
          const { data: clash } = await db.from("menu_items").select("id").eq("slug", slug).limit(1);
          if (clash?.length) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
        }
        const ing = normIng(it.ingredients) ?? [];
        const tag = it.tag === "new" || it.tag === "offer" ? it.tag : null;
        const photo = str(it.photo_url) || (await autoPhoto(db, ctx.origin, cat, { name: nameV, ing }));
        const { data, error } = await db.from("menu_items").insert({
          ...(tag ? { tag, old_price: tag === "offer" ? normPrice(it.old_price) : null } : {}),
          category_id: cat,
          name: nameV,
          price,
          ing,
          note: str(it.note) || null,
          photo_url: photo,
          hidden: Boolean(it.hidden),
          slug,
          sort: ((last?.[0]?.sort as number | undefined) ?? 0) + 10,
        }).select("*");
        out.push(error ? `${nameV}: errore ${error.message}` : `AGGIUNTO ${itemLine(data![0] as Item)}`);
      }
      return out.join("\n") || "niente da aggiungere";
    }

    case "delete_menu_item": {
      const { data, error } = await db.from("menu_items").delete().eq("id", Number(a.id)).select("name");
      if (error) return `errore: ${error.message}`;
      return data?.length ? `cancellato: ${data[0].name}` : "non trovato";
    }

    case "add_category": {
      const title = str(a.title);
      const id = slugify(str(a.id) || title);
      const { data: last } = await db.from("menu_categories").select("sort").order("sort", { ascending: false }).limit(1);
      const { error } = await db.from("menu_categories").insert({ id, title, kicker: str(a.kicker) || null, sort: ((last?.[0]?.sort as number | undefined) ?? 0) + 10 });
      return error ? `errore: ${error.message}` : `categoria creata: ${id} (apparirà sul sito appena contiene un piatto)`;
    }

    case "set_banner": {
      if (a.on === false) {
        const r = await patchContent(db, { banner: { on: false } });
        return r.error ? `errore: ${r.error}` : "ok, cartello tolto";
      }
      const text = str(a.text).slice(0, 160);
      const dish = a.dish_id ? await dishKey(db, Number(a.dish_id)) : null;
      const until = /^\d{4}-\d\d-\d\d$/.test(str(a.until)) ? str(a.until) : null;
      // bez tekstu wraca ostatni baner
      const r = await patchContent(db, { banner: text ? { on: true, text: await translateAll(text, "it"), dish, until } : { on: true } });
      return r.error ? `errore: ${r.error}` : r.content.banner?.on ? "ok, cartello sul sito" : "errore: manca il testo del cartello";
    }

    case "send_newsletter": {
      const topic = isTopic(a.topic) ? a.topic : "new";
      const r = await sendNews(db, ctx.origin, { title: str(a.title), text: str(a.text), topic, dishId: a.dish_id ? Number(a.dish_id) : undefined });
      return r.error ? `errore: ${r.error}` : `ok, e-mail inviate: ${r.sent}`;
    }

    case "set_report": {
      const cur = await readReport(db);
      const next = cleanReport({ ...cur, ...(a.on !== undefined ? { on: Boolean(a.on) } : {}), ...(Array.isArray(a.days) ? { days: a.days } : {}), ...(a.time ? { time: a.time } : {}), ...(Array.isArray(a.parts) ? { parts: a.parts } : {}) });
      const r = await setSetting(db, "report", next);
      return r === "ok" ? `ok: ${summary(next)}` : r;
    }

    case "guest_chats":
      return guestLines(db, str(a.chat), Math.min(Number(a.limit) || 12, 40));

    case "reply_guest": {
      const r = await replyGuest(db, ctx.origin, str(a.chat), str(a.text));
      return r ? `errore: ${r}` : "ok, risposta inviata nella chat";
    }

    case "get_settings": {
      const f = await readFlags(db);
      const lines = (Object.keys(FLAGS) as FlagKey[]).map((k) => {
        const v = f.get(k);
        const on = k === "reports_enabled" || k === "notifications_enabled" ? v !== false : v === true;
        return `${k}: ${on ? "ON" : "OFF"} — ${FLAGS[k]}`;
      });
      const photos = f.get("gallery_photos");
      lines.push(`gallery_photos: ${Array.isArray(photos) && photos.length ? photos.join(", ") : "(foto predefinite)"}`);
      return lines.join("\n");
    }

    case "set_setting": {
      const key = str(a.key);
      if (!(key in FLAGS)) return "errore: chiave sconosciuta";
      return setSetting(db, key, Boolean(a.value));
    }

    case "gallery": {
      const f = await readFlags(db);
      const cur = Array.isArray(f.get("gallery_photos")) ? (f.get("gallery_photos") as string[]) : [];
      const url = str(a.url);
      if (a.action === "list") return cur.length ? cur.join("\n") : "galleria con foto predefinite";
      if (!url.startsWith("https://") && !url.startsWith("/")) return "errore: URL non valido";
      const next = a.action === "add" ? [...cur.filter((u) => u !== url), url].slice(-24) : cur.filter((u) => u !== url);
      const r = await setSetting(db, "gallery_photos", next);
      const enabled = f.get("gallery_enabled") === true;
      return `${r}. Foto in galleria: ${next.length}.${!enabled && a.action === "add" ? " NOTA: la galleria è spenta (gallery_enabled OFF): se l'utente ha chiesto di accenderla chiama subito set_setting gallery_enabled=true, altrimenti diglielo." : ""}`;
    }

    case "get_site_texts": {
      const c = await readContent(db);
      const words = str(a.query).toLowerCase().split(/[\s,;]+/).filter((w) => w.length >= 3);
      const rows = Object.entries(ALL_TEXTS).filter(([k, e]) => {
        if (!words.length) return true;
        const hay = `${k} ${e.label} ${GROUPS[e.group as keyof typeof GROUPS] ?? ""} ${textOf(c, k, "it")}`.toLowerCase();
        return words.some((w) => hay.includes(w));
      });
      if (!rows.length) return "nessun testo trovato";
      if (!words.length || rows.length > 40) return rows.map(([k, e]) => `${k}: ${e.label}`).join("\n");
      return rows.map(([k]) => `${k} = ${textOf(c, k, "it")}`).join("\n");
    }

    case "update_site_texts": {
      const ups = (Array.isArray(a.updates) ? a.updates : []) as Record<string, unknown>[];
      const texts: Record<string, unknown> = {};
      const out: string[] = [];
      for (const u of ups) {
        const key = str(u.key);
        const text = str(u.text);
        if (!(key in ALL_TEXTS) || !text) { out.push(`${key || "?"}: testo non trovato`); continue; }
        texts[key] = await translateAll(text, "it");
        out.push(`OK ${key}`);
      }
      if (!Object.keys(texts).length) return out.join("\n") || "nessuna modifica";
      const r = await patchContent(db, { texts });
      return r.error ? `errore: ${r.error}` : out.join("\n");
    }

    case "get_site_info": {
      const c = await readContent(db);
      const info = { ...DEFAULT_INFO, ...c.info };
      const hours = { ...DEFAULT_HOURS, ...c.hours };
      return [
        ...Object.entries(info).map(([k, v]) => `${k}: ${k === "wifiPassword" && v ? "(impostata)" : v || "(vuoto)"}`),
        ...DAYS_IT.map((d, i) => `orari ${d} (${i}): ${hours[String(i)].map((r) => r.join("–")).join(" e ") || "chiuso"}`),
        ...COLOR_KEYS.map((k) => `colore ${k}: ${c.colors?.[k] ?? DEFAULT_COLORS[k]}`),
        ...SECTIONS.map((k) => `sezione ${k}: ${c.sections?.[k] === false ? "nascosta" : "visibile"}`),
      ].join("\n");
    }

    case "update_site_info": {
      const field = str(a.field) as keyof Info;
      if (!(field in DEFAULT_INFO)) return "errore: campo sconosciuto";
      const value = str(a.value);
      const r = await patchContent(db, { info: { [field]: value } });
      if (r.error) return `errore: ${r.error}`;
      return (r.content.info?.[field] ?? "") === value ? `ok ${field}` : "errore: valore non valido (per i social serve un link https)";
    }

    case "set_opening_hours": {
      const days = (Array.isArray(a.days) ? a.days : []).map(Number).filter((d) => d >= 0 && d <= 6);
      const ranges = normRanges(a.ranges);
      if (!days.length) return "errore: giorni mancanti";
      if (!ranges) return "errore: orari non validi, usa HH:MM";
      const r = await patchContent(db, { hours: Object.fromEntries(days.map((d) => [String(d), ranges])) });
      return r.error ? `errore: ${r.error}` : "ok orari";
    }

    case "set_site_section": {
      const id = str(a.section) as SectionId;
      if (!SECTIONS.includes(id)) return "errore: sezione sconosciuta";
      const r = await patchContent(db, { sections: { [id]: Boolean(a.visible) } });
      return r.error ? `errore: ${r.error}` : "ok sezione";
    }

    case "set_site_color": {
      const id = str(a.color) as ColorKey;
      const hex = str(a.hex);
      if (!COLOR_KEYS.includes(id) || !/^#[0-9a-f]{6}$/i.test(hex)) return "errore: colore non valido, usa #RRGGBB";
      const r = await patchContent(db, { colors: { [id]: hex } });
      return r.error ? `errore: ${r.error}` : "ok colore";
    }

    case "set_site_photo": {
      const slot = str(a.slot) as ImageKey;
      const url = str(a.url);
      if (!IMAGE_KEYS.includes(slot) || !url.startsWith("https://")) return "errore: foto non valida";
      const r = await patchContent(db, { images: { [slot]: url } });
      return r.error ? `errore: ${r.error}` : "ok foto";
    }

    case "undo_site_change": {
      const r = await undoContent(db);
      return r.error ? `errore: ${r.error}` : "ok, ripristinata la versione precedente";
    }

    case "list_reviews": {
      const { data } = await db.from("reviews").select("id,author,rating,body,approved,created_at").order("created_at", { ascending: false }).limit(Math.min(Number(a.limit) || 10, 40));
      return (data ?? []).map((r) => `#${r.id} ${"★".repeat(r.rating)} ${r.author}${r.approved ? "" : " (NASCOSTA)"}: ${r.body}`).join("\n") || "nessuna recensione";
    }

    case "update_review": {
      const id = Number(a.id);
      if (a.action === "delete") {
        const { error } = await db.from("reviews").delete().eq("id", id);
        return error ? `errore: ${error.message}` : "recensione cancellata";
      }
      const row: Record<string, unknown> = {};
      if (a.action === "hide") row.approved = false;
      if (a.action === "show") row.approved = true;
      if (a.action === "edit") {
        if (a.author !== undefined) row.author = str(a.author).slice(0, 60);
        if (a.body !== undefined) row.body = str(a.body).slice(0, 1000);
        if (a.rating !== undefined) row.rating = Math.max(1, Math.min(5, Number(a.rating) || 5));
      }
      const { data, error } = await db.from("reviews").update(row).eq("id", id).select("id");
      return error ? `errore: ${error.message}` : data?.length ? "ok" : "non trovata";
    }

    case "list_messages": {
      let q = db.from("messages").select("id,name,email,phone,body,read,created_at").order("created_at", { ascending: false }).limit(Math.min(Number(a.limit) || 8, 30));
      if (a.unread_only) q = q.eq("read", false);
      const { data } = await q;
      return (data ?? []).map((m) => `#${m.id} ${m.read ? "" : "🆕 "}${new Date(m.created_at).toLocaleString("it-IT", { timeZone: "Europe/Rome" })} — ${m.name ?? "?"} ${m.phone ?? ""} ${m.email ?? ""}\n${m.body}`).join("\n\n") || "nessun messaggio";
    }

    case "mark_messages_read": {
      const ids = (Array.isArray(a.ids) ? a.ids : []).map(Number).filter(Number.isFinite);
      const { error } = await db.from("messages").update({ read: true }).in("id", ids);
      return error ? `errore: ${error.message}` : `segnati come letti: ${ids.length}`;
    }

    case "list_chats": {
      const { data } = await db.from("conversations").select("email,customer_name,unread,last_message_at,code").order("last_message_at", { ascending: false }).limit(Math.min(Number(a.limit) || 10, 30));
      return (data ?? []).map((c) => `${c.unread ? `🆕${c.unread} ` : ""}${c.customer_name ?? "?"} <${c.email}>${c.code ? ` ordine #${c.code}` : ""}`).join("\n") || "nessuna conversazione";
    }

    case "read_chat": {
      const { data: conv } = await db.from("conversations").select("id,customer_name").eq("email", str(a.email).toLowerCase()).limit(1);
      if (!conv?.length) return "conversazione non trovata";
      const { data } = await db.from("chat_messages").select("direction,body_it,created_at").eq("conversation_id", conv[0].id).order("created_at", { ascending: false }).limit(15);
      await db.from("chat_messages").update({ read: true }).eq("conversation_id", conv[0].id).eq("direction", "in");
      await db.from("conversations").update({ unread: 0 }).eq("id", conv[0].id);
      return (data ?? []).reverse().map((m) => `${m.direction === "in" ? "👤 Cliente" : "🍕 Noi"}: ${m.body_it}`).join("\n") || "vuota";
    }

    case "reply_customer":
      return internal(ctx, "/api/admin/chat", { email: str(a.email).toLowerCase(), text: str(a.text) });

    case "list_orders": {
      const { from, to, ymd } = dayRange(str(a.day) || undefined);
      let q = db.from("orders").select("code,status,customer_name,items,created_at,pickup_at").gte("created_at", from).lte("created_at", to).order("created_at");
      if (a.status) q = q.eq("status", str(a.status));
      const { data } = await q;
      const os = (data ?? []) as OrderRow[];
      if (!os.length) return `nessun ordine il ${ymd}`;
      return os.map((o) => `#${o.code} ${o.status} — ${o.customer_name ?? "?"}: ${(o.items ?? []).map((l) => `${l.qty}× ${l.name}`).join(", ")} (€ ${orderTotal(o).toFixed(2).replace(".", ",")})`).join("\n");
    }

    case "set_order_status":
      return internal(ctx, "/api/order/status", { code: str(a.code).replace(/^#/, ""), status: str(a.status) });

    case "report":
      return buildReport(db, str(a.day) || undefined);

    case "admin_access":
      return "ok — link, password e pulsante vengono allegati automaticamente sotto la tua risposta. Scrivi solo una frase breve, senza password.";

    case "remember": {
      const { data, error } = await db.from("bot_memory").insert({ note: str(a.note).slice(0, 500) }).select("id");
      return error ? `errore: ${error.message}` : `memorizzato (#${data?.[0]?.id})`;
    }

    case "forget": {
      const { error } = await db.from("bot_memory").delete().eq("id", Number(a.id));
      return error ? `errore: ${error.message}` : "nota cancellata";
    }
  }
  return `errore: strumento sconosciuto ${name}`;
}

// ---------------------------------------------------------------------------
// POTWIERDZANIE ZMIAN — narzędzia, które coś zmieniają, nie wykonują się od
// razu: bot pokazuje listę „co zrobię" z przyciskami ✅ / ✏️ / ❌.
// ---------------------------------------------------------------------------
export const MUTATING = new Set([
  "update_menu_items",
  "add_menu_items",
  "delete_menu_item",
  "add_category",
  "set_setting",
  "gallery",
  "update_site_texts",
  "update_site_info",
  "set_opening_hours",
  "set_site_section",
  "set_site_color",
  "set_site_photo",
  "undo_site_change",
  "update_review",
  "reply_customer",
  "set_order_status",
  "set_banner",
  "send_newsletter",
  "set_report",
  "reply_guest",
]);

export type PlannedCall = { name: string; args: string };

export const SETTING_IT: Record<string, [string, string]> = {
  ordering_enabled: ["🛵 Accendo gli ordini online", "🛵 Spengo gli ordini online"],
  construction_gate: ["🔒 BLOCCO il sito (pagina con password)", "🔓 SBLOCCO il sito (aperto a tutti)"],
  gallery_enabled: ["🖼 Mostro la galleria foto", "🖼 Nascondo la galleria foto"],
  reports_enabled: ["📊 Accendo il report serale", "📊 Spengo il report serale"],
  notifications_enabled: ["🔔 Accendo le notifiche", "🔔 Spengo le notifiche"],
};

const h = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Czytelny podgląd zaplanowanych zmian (HTML), BEZ wykonywania. */
export async function previewCalls(db: SupabaseClient, calls: PlannedCall[]): Promise<string[]> {
  const out: string[] = [];
  for (const c of calls) {
    let a: Record<string, unknown> = {};
    try {
      a = JSON.parse(c.args || "{}");
    } catch {
      /* zostaw puste */
    }
    switch (c.name) {
      case "update_menu_items": {
        const ups = Array.isArray(a.updates) ? (a.updates as Record<string, unknown>[]) : [];
        const ids = ups.map((u) => Number(u.id));
        const { data } = await db.from("menu_items").select("*").in("id", ids);
        const byId = new Map(((data ?? []) as Item[]).map((i) => [i.id, i]));
        for (const u of ups) {
          const it = byId.get(Number(u.id));
          const name = h(it?.name ?? `#${u.id}`);
          const bits: string[] = [];
          if (u.price !== undefined) bits.push(`${h(it?.price ?? "?")} € → <b>${h(normPrice(u.price) ?? String(u.price))} €</b>`);
          if (u.name !== undefined) bits.push(`nome → <b>${h(str(u.name))}</b>`);
          if (u.ingredients !== undefined) bits.push(`ingredienti → ${h((normIng(u.ingredients) ?? []).join(", "))}`);
          if (u.note !== undefined) bits.push(str(u.note) ? `nota → «${h(str(u.note))}»` : "tolgo la nota");
          if (u.hidden !== undefined) bits.push(u.hidden ? "🙈 <b>nascondo</b> dal sito" : "👁 <b>rimetto</b> sul sito");
          if (u.category_id !== undefined) bits.push(`categoria → ${h(str(u.category_id))}`);
          if (u.photo_url !== undefined) bits.push("📷 nuova foto");
          if (u.tag !== undefined) bits.push(u.tag === "new" ? "✨ <b>novità</b>" : u.tag === "offer" ? "🏷 <b>offerta</b>" : "tolgo il segno novità/offerta");
          if (u.old_price !== undefined) bits.push(`prima ${h(normPrice(u.old_price) ?? "?")} €`);
          out.push(`• <b>${name}</b>: ${bits.join(" · ") || "—"}`);
        }
        break;
      }
      case "add_menu_items":
        for (const it of (Array.isArray(a.items) ? a.items : []) as Record<string, unknown>[]) {
          const ing = normIng(it.ingredients) ?? [];
          out.push(`• ➕ <b>${h(str(it.name))}</b> (${h(str(it.category_id))}) — <b>${h(normPrice(it.price) ?? "?")} €</b>${it.tag === "new" ? " ✨ novità" : it.tag === "offer" ? " 🏷 offerta" : ""}${ing.length ? `<i> · ${h(ing.join(", "))}</i>` : ""}`);
        }
        break;
      case "delete_menu_item": {
        const { data } = await db.from("menu_items").select("name").eq("id", Number(a.id)).limit(1);
        out.push(`• 🗑 <b>Cancello definitivamente</b> ${h(data?.[0]?.name ?? `#${a.id}`)}`);
        break;
      }
      case "add_category":
        out.push(`• 📂 Nuova categoria <b>${h(str(a.title))}</b>`);
        break;
      case "set_setting": {
        const pair = SETTING_IT[str(a.key)];
        out.push(`• ${pair ? pair[a.value ? 0 : 1] : `${h(str(a.key))} → ${a.value ? "ON" : "OFF"}`}`);
        break;
      }
      case "gallery":
        out.push(a.action === "remove" ? "• 🖼 Tolgo una foto dalla galleria" : "• 🖼 Aggiungo la foto alla galleria");
        break;
      case "update_site_texts": {
        const c = await readContent(db);
        for (const u of (Array.isArray(a.updates) ? a.updates : []) as Record<string, unknown>[]) {
          const k = str(u.key);
          out.push(k in ALL_TEXTS
            ? `• ✍️ <b>${h(ALL_TEXTS[k].label)}</b>: «${h(textOf(c, k, "it").slice(0, 140))}» → «<b>${h(str(u.text).slice(0, 300))}</b>» <i>(e traduco in 5 lingue)</i>`
            : `• ⚠️ testo «${h(k)}» non trovato`);
        }
        break;
      }
      case "update_site_info":
        out.push(`• 📇 ${h(str(a.field))} → <b>${h(str(a.value) || "(vuoto)")}</b>`);
        break;
      case "set_opening_hours": {
        const r = normRanges(a.ranges);
        const d = (Array.isArray(a.days) ? a.days : []).map((x) => DAYS_IT[Number(x)] ?? "?").join(", ");
        out.push(`• 🕒 ${h(d)}: <b>${r === null ? "orario non valido" : r.length ? r.map((x) => x.join("–")).join(" e ") : "chiuso"}</b>`);
        break;
      }
      case "set_site_section":
        out.push(`• ${a.visible ? "👁 Mostro" : "🙈 Nascondo"} la sezione <b>${h(SECTION_IT[str(a.section)] ?? str(a.section))}</b>`);
        break;
      case "set_site_color":
        out.push(`• 🎨 Colore ${h(str(a.color))} → <b>${h(str(a.hex))}</b>`);
        break;
      case "set_site_photo":
        out.push(`• 📷 Nuova foto per <b>${h(str(a.slot))}</b>`);
        break;
      case "undo_site_change":
        out.push("• ↩️ Annullo l'ultima modifica al sito");
        break;
      case "update_review":
        out.push(
          `• ⭐ Recensione #${h(str(a.id))}: ${
            a.action === "delete" ? "<b>cancello</b>" : a.action === "hide" ? "nascondo" : a.action === "show" ? "mostro" : "modifico il testo"
          }`
        );
        break;
      case "reply_customer":
        out.push(`• ✉️ Rispondo a ${h(str(a.email))}: <i>«${h(str(a.text).slice(0, 200))}»</i>`);
        break;
      case "set_order_status":
        out.push(`• 🧾 Ordine #${h(str(a.code))} → <b>${h(str(a.status))}</b>`);
        break;
      case "set_banner":
        out.push(a.on === false ? "• 📣 Tolgo il cartello dal sito" : `• 📣 Cartello sul sito: <b>«${h(str(a.text))}»</b>${a.until ? ` fino al ${h(str(a.until))}` : ""}`);
        break;
      case "send_newsletter":
        out.push(`• ✉️ E-mail agli iscritti (${h(isTopic(a.topic) ? TOPICS[a.topic].it : "")}): <b>${h(str(a.title))}</b>\n   <i>${h(str(a.text).slice(0, 300))}</i>`);
        break;
      case "set_report":
        out.push(`• 📊 Riepilogo: <b>${h(summary(cleanReport({ ...(await readReport(db)), ...a })))}</b>`);
        break;
      case "reply_guest":
        out.push(`• 💬 Rispondo nella chat del sito: <i>«${h(str(a.text).slice(0, 200))}»</i>`);
        break;
      default:
        out.push(`• ${h(c.name)}`);
    }
  }
  return out;
}
