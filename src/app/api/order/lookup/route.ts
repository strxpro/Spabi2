import { adminClient } from "@/lib/adminServer";

/**
 * Wczytanie zamówienia do panelu „Moje zamówienie".
 * POST { code, email } → { ok, order } jeśli e-mail + kod pasują.
 * E-mail + kod pełnią rolę prostego zabezpieczenia (edycja tylko z linku/danych klienta).
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: Request) {
  let code = "";
  let email = "";
  try {
    const b = (await request.json()) as { code?: string; email?: string };
    code = String(b.code ?? "").trim();
    email = String(b.email ?? "").trim().toLowerCase();
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!code || !EMAIL_RE.test(email)) {
    return Response.json({ ok: false, error: "bad-params" }, { status: 400 });
  }

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data } = await db
    .from("orders")
    .select("code, customer_name, phone, email, items, note, status, eta_min, lang, pickup_at, wants_time")
    .eq("code", code)
    .limit(1);

  const row = data?.[0] as { email?: string } | undefined;
  if (!row || String(row.email ?? "").toLowerCase() !== email) {
    return Response.json({ ok: false, error: "not-found" }, { status: 404 });
  }

  return Response.json({ ok: true, order: row });
}
