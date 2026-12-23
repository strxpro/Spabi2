import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Lista rezerwacji dla panelu admina.
 * GET /api/admin/orders?secret=... (albo nagłówek x-admin-secret).
 * Odczyt kluczem service_role (omija RLS). Chronione sekretem.
 */

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  if (!isAuthorized(secret)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const db = adminClient();
  if (!db) {
    return Response.json({ ok: false, error: "Server not configured" }, { status: 500 });
  }

  const { data, error } = await db
    .from("orders")
    .select("code, status, customer_name, phone, email, items, note, note_it, eta_min, created_at, ready_at, pickup_at, wants_time, lang, device, source, seconds_on_site, user_agent")
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  return Response.json({ ok: true, orders: data });
}

/**
 * Edycja zamówienia z panelu admina (ołówek): notatka, czas, imię, telefon.
 * POST { code, patch: { note?, eta_min?, customer_name?, phone? } } + x-admin-secret.
 */
export async function POST(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  let body: { code?: string; patch?: Record<string, unknown>; secret?: string; action?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!isAuthorized(secret) && !isAuthorized(body.secret ?? null)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "Server not configured" }, { status: 500 });

  // USUWANIE zamówienia (nieodwracalne) — { action: "delete", code }
  if (body.action === "delete") {
    if (!body.code) return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
    const { error } = await db.from("orders").delete().eq("code", body.code);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true, deleted: body.code });
  }

  if (!body.code || !body.patch) {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }

  // tylko dozwolone pola
  const allowed = ["note", "eta_min", "customer_name", "phone"] as const;
  const patch: Record<string, unknown> = {};
  for (const k of allowed) if (k in body.patch) patch[k] = body.patch[k];
  if (Object.keys(patch).length === 0) {
    return Response.json({ ok: false, error: "Nothing to update" }, { status: 400 });
  }

  const { data, error } = await db.from("orders").update(patch).eq("code", body.code).select().single();
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
  return Response.json({ ok: true, order: data });
}
