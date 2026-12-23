import { dispatch } from "@/lib/dispatch";
import { adminClient } from "@/lib/adminServer";
import { renderOrdersListEmail } from "@/lib/emailTemplate";

/**
 * „Przypomnij mi numer" — publiczny endpoint dla klienta.
 * POST { email } → jeśli e-mail ma zamówienia, wysyła na niego ładną listę
 * wszystkich zamówień (numery, daty, pozycje, status) — przez webhook Make
 * (event:"chat_out", którego trasa już wysyła maile z Reply-To).
 *
 * Bezpieczeństwo: listę dostaje TYLKO właściciel skrzynki (mail idzie na podany
 * adres). Jeśli brak zamówień — nic nie wysyłamy (bez ujawniania).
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
    .select("code, status, created_at, items, lang")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(20);

  const orders = (data ?? []) as { code: string; status: string; created_at: string; items?: unknown; lang?: string }[];
  if (orders.length === 0) return Response.json({ ok: true, count: 0 });

  const lang = orders[0]?.lang ?? "en";
  const { subject, html } = renderOrdersListEmail(
    lang,
    orders.map((o) => ({
      code: o.code,
      status: o.status,
      created_at: o.created_at,
      items: Array.isArray(o.items) ? (o.items as { name: string; qty: number }[]) : [],
    }))
  );

  {
    try {
      await dispatch({
          event: "chat_out",
          to: email,
          replyTo: "info@spabinext.com",
          emailSubject: subject,
          emailHtml: html,
          lang,
        });
    } catch {
      /* Make offline */
    }
  }

  return Response.json({ ok: true, count: orders.length });
}
