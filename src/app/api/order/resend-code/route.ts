import { dispatch } from "@/lib/dispatch";
import { adminClient } from "@/lib/adminServer";
import { renderEmail } from "@/lib/emailTemplate";

/**
 * „Nie pamiętam numeru zamówienia" — klient podaje e-mail, dostaje mailem
 * numer(y) swojego aktywnego zamówienia + link do zarządzania.
 * POST { email } → { ok }. Wysyła przez webhook Make (event:"reminder").
 * Zawsze zwraca ok:true (nie zdradzamy, czy e-mail istnieje w bazie).
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: Request) {
  let email = "";
  try {
    const b = (await request.json()) as { email?: string };
    email = String(b.email ?? "").trim().toLowerCase();
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) return Response.json({ ok: false, error: "bad-email" }, { status: 400 });

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data } = await db
    .from("orders")
    .select("code, items, eta_min, lang")
    .eq("email", email)
    .in("status", ["pending", "scheduled", "preparing"])
    .order("created_at", { ascending: false })
    .limit(1);

  const row = data?.[0] as
    | { code?: string; items?: { name: string; qty: number; price?: string | null }[]; eta_min?: number; lang?: string }
    | undefined;

  if (row?.code) {
    const origin = new URL(request.url).origin;
    const manageUrl = `${origin}/?order=${encodeURIComponent(row.code)}&email=${encodeURIComponent(email)}`;
    const { subject, html } = renderEmail("received", row.lang ?? "en", {
      code: row.code,
      items: Array.isArray(row.items) ? row.items : [],
      eta: row.eta_min ?? null,
      manageUrl,
    });

    {
      try {
        await dispatch({ event: "reminder", email, code: row.code, lang: row.lang ?? "en", emailSubject: subject, emailHtml: html });
      } catch {
        /* Make offline */
      }
    }
  }

  return Response.json({ ok: true });
}
