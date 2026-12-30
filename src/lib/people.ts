import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { dispatch } from "./dispatch";
import { translateAll } from "./contentStore";
import { langOf } from "./guest/core";
import { canMail, replyMail, sendMail } from "./mail";
import { orderTotal } from "./report";
import { DEMO } from "./supabaseConfig";

/**
 * LUDZIE: jedna lista zamiast czterech skrzynek. Ten sam e-mail albo telefon to ta sama osoba,
 * niezależnie od tego, czy pisała w czacie, wysłała formularz, zamawiała czy zapisała się na newsletter.
 */

export type Kind = "chat" | "message" | "mail" | "order" | "news";
export type Person = {
  key: string; name: string | null; email: string | null; phone: string | null; lang: string | null; country: string | null;
  at: string; kind: Kind; text: string; unread: number; kinds: Kind[]; chat: string | null; human: boolean; blocked: boolean; note: string; orders: number; spent: number; news: boolean;
};
export type Entry = { id: string; at: string; kind: Kind; who: "guest" | "ai" | "us"; text: string; sub?: string; ref?: string | number; unread?: boolean };

type Chat = { id: string; email: string | null; verified_at: string | null; name: string | null; lang: string; country: string | null; msgs: number; unread: number; human: boolean; last_at: string; created_at: string };
type Msg = { id: number; name: string | null; email: string | null; phone: string | null; body: string; read: boolean; created_at: string };
type Order = { code: string; status: string; customer_name: string | null; email: string | null; phone: string | null; items: { name: string; qty: number; price?: string | null }[] | null; created_at: string; lang: string | null };
type Sub = { id: string; email: string; lang: string; topics: string[]; verified_at: string | null; unsub_at: string | null; created_at: string };
type Conv = { id: number; email: string; customer_name: string | null; lang: string; unread: number; last_message_at: string };

const low = (s?: string | null) => s?.trim().toLowerCase() || "";
const tel = (s?: string | null) => (s ?? "").replace(/[^\d+]/g, "");
const rows = async <T,>(q: PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> => ((await q).data ?? []) as T[];

async function sources(db: SupabaseClient) {
  const [chats, msgs, orders, subs, convs, notes, blocked] = await Promise.all([
    rows<Chat>(db.from("guest_chats").select("*").order("last_at", { ascending: false }).limit(400)),
    rows<Msg>(db.from("messages").select("*").order("created_at", { ascending: false }).limit(300)),
    rows<Order>(db.from("orders").select("code,status,customer_name,email,phone,items,created_at,lang").order("created_at", { ascending: false }).limit(500)),
    rows<Sub>(db.from("subscribers").select("*").order("created_at", { ascending: false }).limit(1000)),
    rows<Conv>(db.from("conversations").select("*").order("last_message_at", { ascending: false }).limit(300)),
    rows<{ guest_key: string; note: string }>(db.from("guest_notes").select("guest_key,note")),
    rows<{ email: string | null; phone: string | null }>(db.from("blocked_guests").select("email,phone")),
  ]);
  return { chats, msgs, orders, subs, convs, notes, blocked };
}

const TOPIC: Record<string, string> = { new: "piatti nuovi", offer: "offerte", event: "serate", hours: "orari" };

export async function listPeople(db: SupabaseClient): Promise<Person[]> {
  const s = await sources(db);
  const map = new Map<string, Person>();
  /** telefon → klucz osoby, która podała też e-mail */
  const byTel = new Map<string, string>();
  for (const x of [...s.msgs, ...s.orders]) if (low(x.email) && tel(x.phone)) byTel.set(tel(x.phone), low(x.email));
  const put = (key: string, p: Partial<Person> & { at: string; kind: Kind; text: string }) => {
    const old = map.get(key);
    if (!old) {
      map.set(key, { key, name: null, email: null, phone: null, lang: null, country: null, unread: 0, kinds: [p.kind], chat: null, human: false, blocked: false, note: "", orders: 0, spent: 0, news: false, ...p });
      return map.get(key)!;
    }
    old.name ??= p.name ?? null;
    old.email ??= p.email ?? null;
    old.phone ??= p.phone ?? null;
    old.lang ??= p.lang ?? null;
    old.country ??= p.country ?? null;
    old.chat ??= p.chat ?? null;
    old.human ||= p.human ?? false;
    old.unread += p.unread ?? 0;
    if (!old.kinds.includes(p.kind)) old.kinds.push(p.kind);
    if (p.at > old.at) Object.assign(old, { at: p.at, kind: p.kind, text: p.text });
    return old;
  };
  const keyOf = (email?: string | null, phone?: string | null, alt = "") => low(email) || byTel.get(tel(phone)) || tel(phone) || alt;

  // ostatnie zdanie każdej rozmowy jednym zapytaniem
  const last = new Map<string, string>();
  if (s.chats.length) {
    const lines = await rows<{ chat_id: string; role: string; body: string }>(db.from("guest_chat_lines").select("chat_id,role,body").eq("role", "user").order("id", { ascending: false }).limit(1200));
    for (const l of lines) if (!last.has(l.chat_id)) last.set(l.chat_id, l.body);
  }
  for (const c of s.chats) put(c.verified_at ? low(c.email) : `chat:${c.id}`, { name: c.name, email: c.verified_at ? c.email : null, lang: c.lang, country: c.country, at: c.last_at, kind: "chat", text: last.get(c.id) ?? "", unread: c.unread, chat: c.id, human: c.human });
  for (const m of s.msgs) put(keyOf(m.email, m.phone, `msg:${m.id}`), { name: m.name, email: m.email, phone: m.phone, at: m.created_at, kind: "message", text: m.body.split("\n").filter(Boolean)[0] ?? "", unread: m.read ? 0 : 1 });
  for (const c of s.convs) put(low(c.email), { name: c.customer_name, email: c.email, lang: c.lang, at: c.last_message_at, kind: "mail", text: "E-mail", unread: c.unread });
  for (const o of s.orders) {
    const key = keyOf(o.email, o.phone);
    if (!key) continue;
    const p = put(key, { name: o.customer_name, email: o.email, phone: o.phone, lang: o.lang, at: o.created_at, kind: "order", text: (o.items ?? []).map((l) => `${l.qty}× ${l.name}`).join(", ") });
    p.orders++;
    if (o.status !== "cancelled") p.spent += orderTotal(o);
  }
  for (const u of s.subs) if (u.verified_at) put(low(u.email), { email: u.email, lang: u.lang, at: u.unsub_at ?? u.created_at, kind: "news", text: u.unsub_at ? "Si è cancellato dalla newsletter" : `Newsletter: ${(u.topics ?? []).map((t) => TOPIC[t] ?? t).join(", ")}` }).news = !u.unsub_at;
  const no = new Map(s.notes.map((n) => [n.guest_key, n.note]));
  const be = new Set(s.blocked.map((b) => low(b.email)).filter(Boolean));
  const bp = new Set(s.blocked.map((b) => tel(b.phone)).filter(Boolean));
  for (const p of map.values()) {
    p.note = no.get(p.key) ?? "";
    p.blocked = be.has(low(p.email)) || bp.has(tel(p.phone));
  }
  return [...map.values()].sort((a, b) => (a.at < b.at ? 1 : -1));
}

/** Wszystko, co wydarzyło się z jedną osobą, w kolejności. */
export async function timeline(db: SupabaseClient, p: Person): Promise<Entry[]> {
  const out: Entry[] = [];
  const s = await sources(db);
  const mine = (email?: string | null, phone?: string | null) => (p.email && low(email) === low(p.email)) || (p.phone && tel(phone) && tel(phone) === tel(p.phone));
  const chats = s.chats.filter((c) => c.id === p.chat || (c.verified_at && mine(c.email)));
  for (const c of chats) {
    const l = await rows<{ id: number; role: string; body: string; section: string | null; created_at: string }>(db.from("guest_chat_lines").select("*").eq("chat_id", c.id).order("id", { ascending: false }).limit(200));
    for (const x of l) out.push({ id: `c${x.id}`, at: x.created_at, kind: "chat", who: x.role === "user" ? "guest" : x.role === "owner" ? "us" : "ai", text: x.body, sub: x.section ?? undefined });
  }
  for (const m of s.msgs) if (mine(m.email, m.phone) || p.key === `msg:${m.id}`) out.push({ id: `m${m.id}`, at: m.created_at, kind: "message", who: "guest", text: m.body, ref: m.id, unread: !m.read });
  for (const c of s.convs) {
    if (!mine(c.email)) continue;
    const l = await rows<{ id: number; direction: string; body_it: string; created_at: string }>(db.from("chat_messages").select("id,direction,body_it,created_at").eq("conversation_id", c.id).order("created_at", { ascending: false }).limit(100));
    for (const x of l) out.push({ id: `e${x.id}`, at: x.created_at, kind: "mail", who: x.direction === "in" ? "guest" : "us", text: x.body_it });
  }
  for (const o of s.orders) if (mine(o.email, o.phone)) out.push({ id: `o${o.code}`, at: o.created_at, kind: "order", who: "guest", text: (o.items ?? []).map((l) => `${l.qty}× ${l.name}`).join("\n"), sub: `${o.code}, € ${orderTotal(o).toFixed(2).replace(".", ",")}${o.status === "cancelled" ? ", annullato" : ""}`, ref: o.code });
  for (const u of s.subs) if (mine(u.email) && u.verified_at) out.push({ id: `n${u.id}`, at: u.unsub_at ?? u.created_at, kind: "news", who: "guest", text: u.unsub_at ? "Si è cancellato dalla newsletter" : `Iscritto alla newsletter: ${(u.topics ?? []).map((t) => TOPIC[t] ?? t).join(", ")}` });
  return out.sort((a, b) => (a.at === b.at ? a.id.localeCompare(b.id, "en", { numeric: true }) : a.at < b.at ? -1 : 1)).slice(-300);
}

/** Odpowiedź lokalu w czacie na stronie. AI milknie, dopóki ktoś z obsługi nie odda rozmowy. Zwraca tekst błędu. */
export async function replyGuest(db: SupabaseClient, origin: string, chatId: string, text: string): Promise<string> {
  if (!text) return "testo vuoto";
  const { data } = await db.from("guest_chats").select("id,lang,email,verified_at,last_at").eq("id", chatId).limit(1);
  const c = data?.[0] as Pick<Chat, "id" | "lang" | "email" | "verified_at" | "last_at"> | undefined;
  if (!c) return "conversazione non trovata";
  const lang = langOf(c.lang);
  const body = lang === "it" ? text : ((await translateAll(text, "it"))[lang] ?? text);
  const { error } = await db.from("guest_chat_lines").insert({ chat_id: c.id, role: "owner", body });
  if (error) return error.message;
  await db.from("guest_chats").update({ human: true, unread: 0, last_at: new Date().toISOString() }).eq("id", c.id);
  // gość dawno odszedł: odpowiedź dogania go e-mailem
  if (c.verified_at && c.email && Date.now() - Date.parse(c.last_at) > 4 * 60_000) await sendMail(db, c.email, replyMail(origin, lang, body)).catch(() => false);
  return "";
}

/** Odpowiedź e-mailem na wiadomość z formularza (demo: ląduje tylko w panelu). */
export async function replyByMail(db: SupabaseClient, origin: string, email: string, text: string, name?: string | null, langIn?: string | null): Promise<string> {
  const { data } = await db.from("conversations").select("id,lang").eq("email", low(email)).limit(1);
  const lang = langOf(data?.[0]?.lang ?? langIn);
  const body = lang === "it" ? text : ((await translateAll(text, "it"))[lang] ?? text);
  let id = data?.[0]?.id as number | undefined;
  const now = new Date().toISOString();
  if (!id) {
    const r = await db.from("conversations").insert({ email: low(email), customer_name: name ?? null, lang, last_message_at: now }).select("id").single();
    if (r.error) return r.error.message;
    id = r.data.id as number;
  }
  const m = replyMail(origin, lang, body);
  const ok = DEMO && !canMail() ? await sendMail(db, email, m) : await dispatch({ event: "chat_out", to: low(email), email: low(email), emailSubject: m.subject, emailHtml: m.html });
  if (!ok) return "e-mail non inviata";
  await db.from("chat_messages").insert({ conversation_id: id, direction: "out", body_original: body, body_it: text, read: true });
  await db.from("conversations").update({ last_message_at: now, unread: 0 }).eq("id", id);
  return "";
}

/** Dla bota: krótka lista rozmów albo jedna rozmowa. */
export async function guestLines(db: SupabaseClient, chat: string, limit: number): Promise<string> {
  if (chat) {
    const l = await rows<{ role: string; body: string }>(db.from("guest_chat_lines").select("role,body").eq("chat_id", chat).order("id", { ascending: false }).limit(40));
    return l.reverse().map((x) => `${x.role === "user" ? "Ospite" : x.role === "owner" ? "Noi" : "Assistente"}: ${x.body}`).join("\n") || "conversazione vuota";
  }
  const c = await rows<Chat>(db.from("guest_chats").select("*").order("last_at", { ascending: false }).limit(limit));
  if (!c.length) return "nessuna conversazione";
  const out: string[] = [];
  for (const x of c) {
    const q = await rows<{ body: string }>(db.from("guest_chat_lines").select("body").eq("chat_id", x.id).eq("role", "user").order("id", { ascending: false }).limit(1));
    out.push(`chat=${x.id} ${x.email ?? "ospite"} (${x.lang}) ${new Date(x.last_at).toLocaleString("it-IT", { timeZone: "Europe/Rome", dateStyle: "short", timeStyle: "short" })}${x.unread ? ` ${x.unread} da leggere` : ""}: ${q[0]?.body ?? ""}`);
  }
  return out.join("\n");
}
