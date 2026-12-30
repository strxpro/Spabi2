import { adminClient, isAuthorized } from "@/lib/adminServer";
import { str } from "@/lib/guest/core";
import { isTopic, TOPICS } from "@/lib/mail";
import { sendNews } from "@/lib/newsletter";

/** GET → ilu zapisanych na każdy temat i co już wyszło (z podglądem). POST { title, text, topic, dishId? } → wysyłka. */
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function GET(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const [subs, out] = await Promise.all([
    db.from("subscribers").select("topics").not("verified_at", "is", null).is("unsub_at", null).limit(5000),
    db.from("outbox").select("id,kind,to_email,subject,html,status,created_at").order("id", { ascending: false }).limit(300),
  ]);
  const list = (subs.data ?? []) as { topics: string[] }[];
  const by = Object.fromEntries(Object.keys(TOPICS).map((t) => [t, list.filter((s) => (s.topics ?? []).includes(t)).length]));
  const rows = (out.data ?? []) as { id: number; kind: string; to_email: string; subject: string; html: string | null; status: string; created_at: string }[];
  return Response.json({ ok: true, total: list.length, by, sent: rows.filter((r) => r.html || r.kind === "code").slice(0, 25) });
}

export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const r = await sendNews(db, new URL(request.url).origin, { title: str(b.title, 120), text: str(b.text, 1500), topic: isTopic(b.topic) ? b.topic : "new", dishId: Number(b.dishId) || undefined });
  return r.error ? Response.json({ ok: false, error: r.error }, { status: 400 }) : Response.json({ ok: true, sent: r.sent });
}
