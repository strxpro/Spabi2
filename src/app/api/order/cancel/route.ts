import { dispatch } from "@/lib/dispatch";
import { adminClient } from "@/lib/adminServer";
import { renderEmail } from "@/lib/emailTemplate";

/**
 * Anulowanie zamówienia z panelu klienta (podwójne potwierdzenie po stronie UI).
 * POST { code, email } → { ok }. Tylko dla statusów 'pending'/'scheduled'.
 * Ustawia status 'cancelled' — Make (webhook Supabase / cron) może wysłać e-mail
 * i powiadomić kuchnię po włosku.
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

  const { data } = await db.from("orders").select("email, status, lang").eq("code", code).limit(1);
  const row = data?.[0] as { email?: string; status?: string; lang?: string } | undefined;
  if (!row || String(row.email ?? "").toLowerCase() !== email) {
    return Response.json({ ok: false, error: "not-found" }, { status: 404 });
  }
  if (row.status !== "pending" && row.status !== "scheduled") {
    return Response.json({ ok: false, error: "locked", status: row.status }, { status: 409 });
  }

  const { error } = await db.from("orders").update({ status: "cancelled" }).eq("code", code);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  // powiadom Make (e-mail o anulowaniu + info dla kuchni po włosku)
  {
    try {
      const { subject, html } = renderEmail("cancelled", row.lang ?? "en", { code });
      await dispatch({ event: "cancelled", code, email, lang: row.lang ?? "en", emailSubject: subject, emailHtml: html });
    } catch {
      /* Make offline — status i tak zmieniony */
    }
  }

  return Response.json({ ok: true });
}
