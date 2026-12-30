import { adminClient, isAuthorized } from "@/lib/adminServer";
import { listPeople } from "@/lib/people";
import { orderTotal, readReport, romeDay, type OrderRow } from "@/lib/report";
import { DEMO } from "@/lib/supabaseConfig";

/** Ekran „Oggi": liczby, wykres i to, co czeka na odpowiedź. ?days=1|7|30 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const days = [1, 7, 30].includes(Number(new URL(request.url).searchParams.get("days"))) ? Number(new URL(request.url).searchParams.get("days")) : 7;
  const from = romeDay(days - 1);
  const wide = romeDay(Math.max(days, 7) - 1);
  const [cnt, people, orders, subs, flags, report] = await Promise.all([
    db.from("site_counters").select("day,key,n").gte("day", wide).limit(6000),
    listPeople(db),
    db.from("orders").select("code,status,items,created_at").gte("created_at", `${from}T00:00:00Z`),
    db.from("subscribers").select("topics").not("verified_at", "is", null).is("unsub_at", null).limit(2000),
    db.from("site_settings").select("key,value").in("key", ["construction_gate", "ordering_enabled"]),
    readReport(db),
  ]);
  const rows = (cnt.data ?? []) as { day: string; key: string; n: number }[];
  const sum = new Map<string, number>();
  const perDay = new Map<string, number>();
  for (const r of rows) {
    if (r.day >= from) sum.set(r.key, (sum.get(r.key) ?? 0) + Number(r.n));
    if (r.key === "view") perDay.set(r.day, (perDay.get(r.day) ?? 0) + Number(r.n));
  }
  const top = (prefix: string, n: number) => [...sum].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => ({ k: k.slice(prefix.length), n: v })).sort((a, b) => b.n - a.n).slice(0, n);
  const f = new Map(((flags.data ?? []) as { key: string; value: unknown }[]).map((r) => [r.key, r.value]));
  const os = ((orders.data ?? []) as OrderRow[]).filter((o) => o.status !== "cancelled");
  const span = Math.max(days, 7);
  return Response.json({
    ok: true,
    demo: DEMO,
    counters: !cnt.error,
    locked: f.get("construction_gate") === true,
    ordering: f.get("ordering_enabled") === true,
    report,
    days,
    chart: Array.from({ length: span }, (_, i) => romeDay(span - 1 - i)).map((d) => ({ d, n: perDay.get(d) ?? 0 })),
    n: { views: sum.get("view") ?? 0, chats: sum.get("chat:open") ?? 0, msgs: sum.get("chat:msg") ?? 0, mails: sum.get("chat:mail") ?? 0, calls: sum.get("cta:call") ?? 0, ways: sum.get("cta:where") ?? 0, newsOn: sum.get("news:on") ?? 0, newsOff: sum.get("news:off") ?? 0, orders: os.length, money: os.reduce((s, o) => s + orderTotal(o), 0), subs: (subs.data ?? []).length },
    dishes: top("dish:", 6),
    langs: top("lang:", 6),
    from: top("from:", 6),
    devs: top("dev:", 3),
    secs: top("sec:", 7),
    waiting: people.filter((p) => p.unread > 0).slice(0, 8),
    unread: people.reduce((s, p) => s + p.unread, 0),
  });
}
