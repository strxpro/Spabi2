import { randomUUID } from "node:crypto";
import { after } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminClient } from "@/lib/adminServer";
import { notifyAdmins } from "@/lib/bot/notify";
import { esc } from "@/lib/bot/telegram";
import { answer } from "@/lib/guest/brain";
import { bump, langOf, newToken, str, tooFast } from "@/lib/guest/core";
import { speaks } from "@/lib/guest/speaks";
import { loadSite } from "@/lib/siteServer";

/**
 * CZAT GOŚCIA. Token rozmowy zna tylko telefon gościa (nagłówek x-chat).
 * GET  → historia i nowe wiadomości (?after=id)
 * POST { text, lang, section, tip? } → odpowiedź
 * Po trzech wiadomościach rozmowa czeka na potwierdzony e-mail.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const FREE = 3;
const PER_DAY = 60;

type Chat = { id: string; token: string; email: string | null; verified_at: string | null; msgs: number; human: boolean; unread: number };

const find = async (db: SupabaseClient, token: string) => {
  if (!token) return null;
  const { data } = await db.from("guest_chats").select("id,token,email,verified_at,msgs,human,unread").eq("token", token).limit(1);
  return (data?.[0] as Chat | undefined) ?? null;
};

export async function GET(request: Request) {
  const db = adminClient();
  const c = db && (await find(db, str(request.headers.get("x-chat"), 60)));
  if (!db || !c) return Response.json({ ok: false, error: "no-chat" }, { status: 404 });
  const from = Number(new URL(request.url).searchParams.get("after")) || 0;
  const { data } = await db.from("guest_chat_lines").select("id,role,body,created_at").eq("chat_id", c.id).gt("id", from).order("id", { ascending: false }).limit(60);
  return Response.json({ ok: true, lines: (data ?? []).reverse(), email: c.verified_at ? c.email : null, human: c.human, gate: !c.verified_at && c.msgs >= FREE });
}

export async function POST(request: Request) {
  if (tooFast(request, "chat", 14)) return Response.json({ ok: false, error: "slow" }, { status: 429 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-db" }, { status: 503 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const text = str(b.text, 500);
  const section = str(b.section, 24);
  const page = langOf(b.lang);
  if (!text) return Response.json({ ok: false, error: "empty" }, { status: 400 });
  const site = await loadSite();
  if (site.gate || site.content.sections?.chat === false) return Response.json({ ok: false, error: "off" }, { status: 403 });

  const now = new Date().toISOString();
  let c = await find(db, str(request.headers.get("x-chat"), 60));
  const fresh = !c;
  let made: PromiseLike<{ error: unknown }> | null = null;
  if (!c) {
    const row = {
      id: randomUUID(), token: newToken(), lang: page, msgs: 0, unread: 0, human: false,
      country: request.headers.get("x-vercel-ip-country"), device: /mobi|iphone|android/i.test(request.headers.get("user-agent") ?? "") ? "phone" : "desk", last_at: now,
    };
    made = db.from("guest_chats").insert(row);
    c = { ...row, email: null, verified_at: null };
  }
  const { data: past } = fresh ? { data: [] } : await db.from("guest_chat_lines").select("role,body,created_at").eq("chat_id", c.id).order("id", { ascending: false }).limit(80);
  const lines = ((past ?? []) as { role: "user" | "assistant" | "owner"; body: string; created_at: string }[]).reverse();
  // licznik z samych wiadomości: nie rozjedzie się, gdy ktoś pisze szybciej, niż zapisuje się rozmowa
  const sent = Math.max(c.msgs, lines.filter((l) => l.role === "user").length);
  if (!c.verified_at && sent >= FREE) return Response.json({ ok: false, error: "email", gate: true, token: c.token }, { status: 402 });
  const day = Date.now() - 86_400_000;
  if (lines.filter((l) => l.role === "user" && Date.parse(l.created_at) > day).length >= PER_DAY) return Response.json({ ok: false, error: "limit", token: c.token }, { status: 429 });

  // odpowiadamy w języku pytania, nawet gdy strona jest ustawiona na inny
  const lang = speaks([text, ...lines.filter((l) => l.role === "user").slice(-3).reverse().map((l) => l.body)], page);

  // dymek, od którego zaczęła się rozmowa, jest jej pierwszym zdaniem
  const tip = str(b.tip, 200);
  const add: Record<string, unknown>[] = [];
  if (tip) add.push({ chat_id: c.id, role: "assistant", body: tip, section, created_at: now });
  add.push({ chat_id: c.id, role: "user", body: text, section, created_at: now });
  /** Zapis pytania biegnie obok pisania odpowiedzi, żeby gość nie czekał na bazę. */
  const asked = (async () => {
    const m = made && (await made);
    if (m?.error) return false;
    return !(await db.from("guest_chat_lines").insert(add)).error;
  })();
  const msgs = sent + 1;
  const touch = (extra: Record<string, unknown> = {}) => db.from("guest_chats").update({ msgs, lang, unread: c.unread + 1, last_at: new Date().toISOString(), ...extra }).eq("id", c.id);
  const gate = !c.verified_at && msgs >= FREE;

  // przy rozmowie siedzi człowiek: AI milczy, obsługa dostaje znać
  if (c.human) {
    if (!(await asked)) return Response.json({ ok: false, error: "db" }, { status: 503 });
    await touch();
    after(() => notifyAdmins(`<b>Chat del sito</b>\n${esc(c.email ?? "Ospite")}: ${esc(text)}`));
    return Response.json({ ok: true, token: c.token, human: true, gate: false });
  }

  const [a, saved] = await Promise.all([answer({ site, lang, section, history: [...lines, ...(tip ? [{ role: "assistant" as const, body: tip }] : [])], text }), asked]);
  if (!saved) return Response.json({ ok: false, error: "db" }, { status: 503 });
  const id = c.id;
  after(async () => {
    await Promise.all([
      db.from("guest_chat_lines").insert({ chat_id: id, role: "assistant", body: a.text, section }),
      touch(),
      bump(db, fresh ? ["chat:open", "chat:msg"] : ["chat:msg"]).catch(() => {}),
    ]);
  });
  return Response.json({ ok: true, token: c.token, text: a.text, dishes: a.dishes, acts: a.acts, gate });
}
