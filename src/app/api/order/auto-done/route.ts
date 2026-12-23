import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Auto-„odebrane": zamówienia w stanie `ready` starsze niż X minut → `done`.
 * Wołane cyklicznie z Make (Schedule co 15 min) → GET /api/order/auto-done?secret=...&mins=30
 * Zwraca liczbę oznaczonych zamówień.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  const auth = request.headers.get("authorization") ?? "";
  const cronOk = !!process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`;
  if (!isAuthorized(secret) && !cronOk) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const mins = Math.max(1, Number(url.searchParams.get("mins") ?? "30") || 30);
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const cutoff = new Date(Date.now() - mins * 60_000).toISOString();

  // gotowe i leżące dłużej niż `mins` → uznajemy za odebrane
  const { data, error } = await db
    .from("orders")
    .update({ status: "done", done_at: new Date().toISOString() })
    .eq("status", "ready")
    .lt("ready_at", cutoff)
    .select("code");
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  const codes = (data ?? []).map((o) => (o as { code: string }).code);
  return Response.json({ ok: true, marked: codes.length, codes });
}
