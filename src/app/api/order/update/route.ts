import { adminClient } from "@/lib/adminServer";
import { estimatePrep, romeParts } from "@/lib/openingHours";

/**
 * Edycja zamówienia z panelu „Moje zamówienie" (godzina / pozycje / uwagi).
 * POST { code, email, items?, note?, pickup_at? } → { ok, order }
 * Edycja dozwolona tylko dla statusów 'pending' i 'scheduled' (przed piecem).
 * Przelicza eta_min i notify_at.
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
type Item = { name: string; qty: number; price?: string | null };

export async function POST(request: Request) {
  let code = "";
  let email = "";
  let items: Item[] | undefined;
  let note: string | undefined;
  let pickupAt: string | null | undefined;
  try {
    const b = (await request.json()) as {
      code?: string;
      email?: string;
      items?: Item[];
      note?: string;
      pickup_at?: string | null;
    };
    code = String(b.code ?? "").trim();
    email = String(b.email ?? "").trim().toLowerCase();
    if (Array.isArray(b.items)) items = b.items;
    if (typeof b.note === "string") note = b.note;
    if (b.pickup_at !== undefined) pickupAt = b.pickup_at;
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!code || !EMAIL_RE.test(email)) {
    return Response.json({ ok: false, error: "bad-params" }, { status: 400 });
  }

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data } = await db.from("orders").select("*").eq("code", code).limit(1);
  const row = data?.[0] as
    | { email?: string; status?: string; items?: Item[]; eta_min?: number }
    | undefined;
  if (!row || String(row.email ?? "").toLowerCase() !== email) {
    return Response.json({ ok: false, error: "not-found" }, { status: 404 });
  }
  if (row.status !== "pending" && row.status !== "scheduled") {
    return Response.json({ ok: false, error: "locked", status: row.status }, { status: 409 });
  }

  const nextItems = items ?? (Array.isArray(row.items) ? row.items : []);
  const totalQty = nextItems.reduce((s, l) => s + (Number(l.qty) || 0), 0);

  const scheduled = pickupAt !== undefined ? !!pickupAt : undefined;
  const pickupDate = pickupAt ? new Date(pickupAt) : null;
  const pickupMin = pickupDate ? romeParts(pickupDate).minutes : undefined;
  const eta = estimatePrep(totalQty, pickupMin);

  const patch: Record<string, unknown> = { eta_min: eta };
  if (items) patch.items = nextItems;
  if (note !== undefined) patch.note = note.trim() || null;
  if (pickupAt !== undefined) {
    patch.pickup_at = pickupDate ? pickupDate.toISOString() : null;
    patch.wants_time = !!pickupDate;
    patch.status = pickupDate ? "scheduled" : "pending";
    patch.notify_at = pickupDate
      ? new Date(pickupDate.getTime() - eta * 60000).toISOString()
      : new Date().toISOString();
  }

  const { data: upd, error } = await db
    .from("orders")
    .update(patch)
    .eq("code", code)
    .select("code, items, note, status, eta_min, pickup_at, wants_time")
    .limit(1);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  return Response.json({ ok: true, order: upd?.[0] ?? null, scheduled });
}
