import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Oznacza zamówienie jako GOTOWE (status = 'ready').
 * Używane przez:
 *   • magiczny link w wiadomości WhatsApp (CallMeBot) — metoda GET (klik),
 *   • make.com po odczytaniu odpowiedzi z WhatsApp Cloud API — metoda POST.
 *
 * Zabezpieczenie: sekret ORDER_ADMIN_SECRET (query `secret` albo nagłówek
 * `x-admin-secret`). Zapis kluczem SERVICE_ROLE (tylko serwer — omija RLS).
 *
 * Wymagane zmienne środowiskowe (serwerowe, NIE NEXT_PUBLIC):
 *   SUPABASE_SERVICE_ROLE_KEY   — klucz service_role z Supabase
 *   ORDER_ADMIN_SECRET          — dowolny długi sekret
 *   NEXT_PUBLIC_SUPABASE_URL    — (już ustawione)
 */

export const dynamic = "force-dynamic"; // nigdy nie cache'uj (mutacja)

type Order = {
  code: string;
  status: string;
  phone: string | null;
  customer_name: string | null;
  email: string | null;
  items: unknown;
  eta_min: number | null;
  ready_at: string | null;
};

async function markReady(code: string): Promise<{ ok: boolean; status: number; order?: Order; error?: string }> {
  const db = adminClient();
  if (!db) return { ok: false, status: 500, error: "Server not configured (missing SUPABASE_SERVICE_ROLE_KEY)." };

  const { data, error } = await db.rpc("mark_order_ready", { order_code: code });
  if (error) return { ok: false, status: 500, error: error.message };
  const order = (Array.isArray(data) ? data[0] : data) as Order | null;
  if (!order) return { ok: false, status: 404, error: "Order not found." };
  return { ok: true, status: 200, order };
}

/** make.com / integracje — POST { code } + nagłówek x-admin-secret (albo secret w ciele). */
export async function POST(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  let code: string | undefined;
  try {
    const body = (await request.json()) as { code?: string; secret?: string };
    code = body.code;
    if (!isAuthorized(secret) && !isAuthorized(body.secret ?? null)) {
      return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!code) return Response.json({ ok: false, error: "Missing code" }, { status: 400 });

  const res = await markReady(code);
  return Response.json(
    res.ok ? { ok: true, order: res.order } : { ok: false, error: res.error },
    { status: res.status }
  );
}

/** Magiczny link (klik w WhatsApp): GET ?code=SPABI-XXXX&secret=... → strona potwierdzenia. */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const secret = searchParams.get("secret");

  const page = (title: string, msg: string, color: string) =>
    new Response(
      `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="margin:0;font-family:system-ui,sans-serif;background:#ece2ce;color:#2b130f;display:grid;place-items:center;min-height:100vh"><div style="text-align:center;padding:2rem"><div style="font-size:4rem">🍕</div><h1 style="color:${color};margin:.5rem 0">${title}</h1><p style="opacity:.75">${msg}</p></div></body></html>`,
      { status: 200, headers: { "content-type": "text/html; charset=utf-8" } }
    );

  if (!isAuthorized(secret)) return page("Brak dostępu", "Nieprawidłowy sekret.", "#b9241d");
  if (!code) return page("Błąd", "Brak numeru zamówienia.", "#b9241d");

  const res = await markReady(code);
  if (!res.ok) return page("Ups", res.error ?? "Nie udało się.", "#b9241d");
  return page(`${code} — gotowe ✔`, "Status ustawiony na „ready”. Klient dostanie powiadomienie.", "#e1322a");
}
