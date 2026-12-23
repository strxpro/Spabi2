import { dispatch } from "@/lib/dispatch";
import { adminClient } from "@/lib/adminServer";
import { renderReviewThanksEmail } from "@/lib/emailTemplate";

/**
 * Podziękowanie za opinię — wołane przez stronę zaraz po dodaniu recenzji.
 * POST { id, email, lang }
 *
 * Bezpieczeństwo: endpoint jest publiczny (strona woła go kluczem anon), więc
 * NIE ufamy treści z żądania — bierzemy tylko `id` opinii, a autora, ocenę
 * i treść czytamy z bazy kluczem service_role. E-mail musi zgadzać się z tym
 * zapisanym przy opinii, inaczej nic nie wysyłamy (nikt nie wyśle maila
 * na obcy adres). Wysyłka idzie przez make.com (trasa CHAT_OUT).
 */
export const dynamic = "force-dynamic";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export async function POST(request: Request) {
  let body: { id?: number; email?: string; lang?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }

  const id = Number(body.id);
  const email = String(body.email ?? "").trim().toLowerCase();
  const lang = String(body.lang ?? "en").slice(0, 2);
  if (!Number.isFinite(id) || !EMAIL_RE.test(email)) {
    return Response.json({ ok: false, error: "missing-params" }, { status: 400 });
  }

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  // opinia musi istnieć i mieć DOKŁADNIE ten e-mail
  const { data } = await db
    .from("reviews")
    .select("id, author, rating, body, email, thanked")
    .eq("id", id)
    .limit(1);
  const rev = data?.[0] as
    | { id: number; author: string; rating: number; body: string; email: string | null; thanked: boolean | null }
    | undefined;
  if (!rev || (rev.email ?? "").toLowerCase() !== email) {
    return Response.json({ ok: false, error: "not-found" }, { status: 404 });
  }
  if (rev.thanked) return Response.json({ ok: true, already: true }); // idempotentnie

  let sent = false;
  {
    const { subject, html } = renderReviewThanksEmail(lang, {
      name: rev.author,
      rating: rev.rating,
      body: rev.body,
    });
    try {
      const delivered = await dispatch({
          event: "chat_out",
          to: email,
          replyTo: "info@spabinext.com",
          emailSubject: subject,
          emailHtml: html,
          lang,
        });
      sent = delivered;
    } catch {
      /* Make offline — opinia i tak jest zapisana */
    }
  }

  await db.from("reviews").update({ thanked: true }).eq("id", id);
  return Response.json({ ok: true, sent });
}
