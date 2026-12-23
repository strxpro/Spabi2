import { dispatch } from "@/lib/dispatch";
import { adminClient, isAuthorized } from "@/lib/adminServer";
import { renderReviewEmail } from "@/lib/emailTemplate";

/**
 * Prośba o opinię: dla zamówień `done` starszych niż X min (i jeszcze
 * niepytanych) wysyła mail z gwiazdkami. Wołane cyklicznie z Make
 * (Schedule co 15 min) → GET /api/order/review-request?secret=...&mins=30
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  const auth = request.headers.get("authorization") ?? "";
  const cronOk = !!process.env.CRON_SECRET && auth === `Bearer ${process.env.CRON_SECRET}`;
  if (!isAuthorized(secret) && !cronOk) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const mins = Math.max(1, Number(url.searchParams.get("mins") ?? "30") || 30);
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const cutoff = new Date(Date.now() - mins * 60_000).toISOString();
  const { data } = await db
    .from("orders")
    .select("code, email, lang")
    .eq("status", "done")
    .eq("review_asked", false)
    .not("email", "is", null)
    .lt("done_at", cutoff)
    .limit(50);

  const orders = (data ?? []) as { code: string; email: string; lang?: string }[];
  let sent = 0;

  for (const o of orders) {
    const { subject, html } = renderReviewEmail(o.lang ?? "en", o.code);
    {
      try {
        await dispatch({ event: "chat_out", to: o.email, replyTo: "info@spabinext.com", emailSubject: subject, emailHtml: html, lang: o.lang ?? "en" });
      } catch {
        /* Make offline */
      }
    }
    await db.from("orders").update({ review_asked: true }).eq("code", o.code);
    sent += 1;
  }

  return Response.json({ ok: true, sent });
}
