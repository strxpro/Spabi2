import { adminClient } from "@/lib/adminServer";

/**
 * Sprawdza gościa po e-mailu (publiczne, dla toasta na stronie):
 * GET /api/order/check-guest?email=...
 *   → { ok, returning: bool, blocked: bool, name, reason }
 * returning = ma wcześniejsze zamówienia; blocked = na czarnej liście.
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function GET(request: Request) {
  const email = (new URL(request.url).searchParams.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return Response.json({ ok: false, error: "bad-email" }, { status: 400 });

  const db = adminClient();
  if (!db) return Response.json({ ok: true, returning: false, blocked: false });

  // czarna lista
  let blocked = false;
  let reason: string | null = null;
  try {
    const { data: b } = await db.from("blocked_guests").select("reason").ilike("email", email).limit(1);
    if (b && b.length) {
      blocked = true;
      reason = (b[0] as { reason?: string }).reason ?? null;
    }
  } catch {
    /* brak tabeli — ignoruj */
  }

  // wcześniejsze zamówienia (imię z ostatniego)
  let returning = false;
  let name: string | null = null;
  const { data: ord } = await db
    .from("orders")
    .select("customer_name")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(1);
  if (ord && ord.length) {
    returning = true;
    name = (ord[0] as { customer_name?: string }).customer_name ?? null;
  }

  return Response.json({ ok: true, returning, blocked, name, reason });
}
