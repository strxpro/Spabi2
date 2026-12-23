import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Statystyki panelu (jedno zapytanie dla dashboardu).
 * GET → { likesTotal, topPizzas, ordersTotal, ordersPending, ordersToday, messagesUnread }
 * Służy też jako sonda logowania (401 = złe hasło).
 */

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const secret =
    new URL(request.url).searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  if (!isAuthorized(secret)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const db = adminClient();
  if (!db) {
    // brak service_role — pozwól się zalogować, statystyki ograniczone
    return Response.json({ ok: true, limited: true });
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [likes, orders, ordersPending, ordersToday, msgs] = await Promise.all([
    db.from("pizzas").select("slug, likes").order("likes", { ascending: false }),
    db.from("orders").select("code", { count: "exact", head: true }),
    db.from("orders").select("code", { count: "exact", head: true }).in("status", ["pending", "preparing"]),
    db.from("orders").select("code", { count: "exact", head: true }).gte("created_at", today.toISOString()),
    db.from("messages").select("id", { count: "exact", head: true }).eq("read", false),
  ]);

  const likesRows = likes.data ?? [];
  return Response.json({
    ok: true,
    likesTotal: likesRows.reduce((s, r) => s + (r.likes ?? 0), 0),
    topPizzas: likesRows.slice(0, 3),
    ordersTotal: orders.count ?? null,
    ordersPending: ordersPending.count ?? null,
    ordersToday: ordersToday.count ?? null,
    messagesUnread: msgs.count ?? null,
  });
}
