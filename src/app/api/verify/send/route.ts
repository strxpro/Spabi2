import { dispatch } from "@/lib/dispatch";
import { adminClient } from "@/lib/adminServer";
import { renderEmail } from "@/lib/emailTemplate";

/**
 * Wysyła 5-cyfrowy kod weryfikacyjny na e-mail klienta.
 * POST { email, locale } → generuje kod, zapisuje w email_codes (service_role),
 * i wywołuje webhook Make (event:"code") → Make wysyła e-mail w języku klienta
 * (przez /api/email-template?event=code…).
 */

export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: Request) {
  let email = "";
  let locale = "en";
  try {
    const body = (await request.json()) as { email?: string; locale?: string };
    email = String(body.email ?? "").trim().slice(0, 160);
    locale = String(body.locale ?? "en").slice(0, 5);
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!EMAIL_RE.test(email)) {
    return Response.json({ ok: false, error: "bad-email" }, { status: 400 });
  }

  const code = String(Math.floor(10000 + Math.random() * 90000)); // 5 cyfr

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { error } = await db.from("email_codes").insert({ email, code });
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  // odpal Make (jeśli skonfigurowany) — wyśle e-mail z kodem w języku klienta
  {
    try {
      // gotowy temat + HTML PROSTO w payloadzie webhooka — w Make wystarczy
      // zmapować {{emailSubject}} / {{emailHtml}} z modułu Webhook (bez HTTP).
      const { subject, html } = renderEmail("code", locale, { code });
      await dispatch({ event: "code", email, code, lang: locale, emailSubject: subject, emailHtml: html });
    } catch {
      /* Make offline — kod i tak zapisany */
    }
  }

  return Response.json({ ok: true });
}
