import { after } from "next/server";
import { adminClient } from "@/lib/adminServer";
import { bump, checkCode, EMAIL, langOf, newToken, originOf, sendCode, str, tooFast } from "@/lib/guest/core";
import { helloMail, isTopic, sendMail, type Topic } from "@/lib/mail";

/**
 * NEWSLETTER z wyborem tematów.
 * POST { email, lang }                 → kod na e-mail
 * POST { email, code, topics?, lang }  → zapis (albo odczyt wyboru, gdy ktoś już jest zapisany)
 * GET  nagłówek x-news                 → aktualny wybór (link z e-maila niesie token)
 * PUT  nagłówek x-news { topics } | { stop } | { again }
 */
export const dynamic = "force-dynamic";

type Sub = { id: string; email: string; lang: string; topics: string[]; token: string; verified_at: string | null; unsub_at: string | null };
const mask = (e: string) => e.replace(/^(.{2}).*(@.*)$/, "$1…$2");
const view = (s: Sub) => ({ ok: true, token: s.token, email: mask(s.email), topics: s.topics ?? [], on: !s.unsub_at });
const topicsOf = (v: unknown): Topic[] => [...new Set((Array.isArray(v) ? v : []).filter(isTopic))];

const byToken = async (request: Request) => {
  const db = adminClient();
  const token = str(request.headers.get("x-news"), 60);
  if (!db || !token) return { db, sub: undefined };
  const { data } = await db.from("subscribers").select("*").eq("token", token).limit(1);
  return { db, sub: data?.[0] as Sub | undefined };
};

export async function GET(request: Request) {
  const { sub } = await byToken(request);
  return sub ? Response.json(view(sub)) : Response.json({ ok: false, error: "no-sub" }, { status: 404 });
}

export async function POST(request: Request) {
  if (tooFast(request, "news", 10)) return Response.json({ ok: false, error: "slow" }, { status: 429 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-db" }, { status: 503 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = str(b.email, 120).toLowerCase();
  const lang = langOf(b.lang);
  if (!EMAIL.test(email)) return Response.json({ ok: false, error: "bad-email" }, { status: 400 });
  if (b.code === undefined) {
    const r = await sendCode(db, originOf(request), email, lang);
    return Response.json(r, { status: r.ok ? 200 : r.error === "wait" ? 429 : 503 });
  }
  if (!(await checkCode(db, email, str(b.code, 12)))) return Response.json({ ok: false, error: "code" }, { status: 400 });
  const topics = topicsOf(b.topics);
  const now = new Date().toISOString();
  const { data } = await db.from("subscribers").select("*").eq("email", email).limit(1);
  const old = data?.[0] as Sub | undefined;
  if (old && !topics.length) return Response.json(view(old));
  const row: Sub = { id: old?.id ?? crypto.randomUUID(), email, lang, topics, token: old?.token ?? newToken(), verified_at: old?.verified_at ?? now, unsub_at: null };
  const { error } = old ? await db.from("subscribers").update({ lang, topics, unsub_at: null, verified_at: row.verified_at }).eq("id", old.id) : await db.from("subscribers").insert(row);
  if (error) return Response.json({ ok: false, error: "db" }, { status: 503 });
  if (!old || old.unsub_at) {
    const origin = originOf(request);
    after(async () => {
      await sendMail(db, email, helloMail(origin, lang, topics, row.token)).catch(() => {});
      await bump(db, ["news:on"]).catch(() => {});
    });
  }
  return Response.json(view(row));
}

export async function PUT(request: Request) {
  const { db, sub } = await byToken(request);
  if (!db || !sub) return Response.json({ ok: false, error: "no-sub" }, { status: 404 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const patch: Partial<Sub> = {};
  if (b.stop === true) patch.unsub_at = new Date().toISOString();
  else if (b.again === true) patch.unsub_at = null;
  else {
    patch.topics = topicsOf(b.topics);
    if (!patch.topics.length) return Response.json({ ok: false, error: "pick" }, { status: 400 });
    patch.unsub_at = null;
  }
  const { error } = await db.from("subscribers").update(patch).eq("id", sub.id);
  if (error) return Response.json({ ok: false, error: "db" }, { status: 503 });
  if (b.stop === true && !sub.unsub_at) after(() => bump(db, ["news:off"]).catch(() => {}));
  return Response.json(view({ ...sub, ...patch }));
}
