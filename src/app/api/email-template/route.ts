import { adminClient, isAuthorized } from "@/lib/adminServer";
import { renderEmail, EMAIL_LOCALES, type EmailEvent, type EmailLocale, type EmailItem } from "@/lib/emailTemplate";
import { buildCaption, buildReplyMarkup, EVENT_TO_STATUS, type TgOrder } from "@/lib/telegramView";

/**
 * Generator PIĘKNYCH, WIELOJĘZYCZNYCH e-maili dla Make.com.
 * Make woła ten endpoint (HTTP → Make a request), a w odpowiedzi dostaje
 * gotowy `to`, `subject` i `html` w języku klienta — wystarczy podpiąć pod
 * moduł Email (OVH SMTP).
 *
 * GET /api/email-template?event=ready&code=48213&secret=SECRET[&locale=pl]
 *   event:  code | received | preparing | ready | cancelled
 *   code:   numer zamówienia (opcjonalnie — wtedy dociąga dane z bazy)
 *   locale: it|pl|en|es|fr|de (opcjonalnie — nadpisuje język z bazy)
 *   secret: ORDER_ADMIN_SECRET
 *
 * Zwraca: { ok, to, subject, html, code, lang }
 *
 * Cała logika renderu żyje w @/lib/emailTemplate (współdzielona z /api/verify
 * i ReserveWidget) — tu zostaje tylko autoryzacja + dociągnięcie z bazy.
 */

export const dynamic = "force-dynamic";

const EVENTS: EmailEvent[] = ["code", "received", "preparing", "ready", "cancelled"];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const secret = url.searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  if (!isAuthorized(secret)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const event = (url.searchParams.get("event") ?? "ready") as EmailEvent;
  if (!EVENTS.includes(event)) return Response.json({ ok: false, error: "unknown-event" }, { status: 400 });

  const code = url.searchParams.get("code") ?? "";
  const localeParam = url.searchParams.get("locale") as EmailLocale | null;

  // dociągnij dane zamówienia z bazy (jeśli mamy kod)
  let to: string | null = null;
  let items: EmailItem[] = [];
  let eta: number | null = null;
  let lang: EmailLocale = "en";
  let orderRow: TgOrder | null = null;

  if (code) {
    const db = adminClient();
    if (db) {
      const { data } = await db
        .from("orders")
        .select("email, items, eta_min, lang, code, status, customer_name, phone, note_it, note, pickup_at, wants_time")
        .eq("code", code)
        .limit(1);
      const row = data?.[0] as
        | { email?: string; items?: EmailItem[]; eta_min?: number; lang?: string }
        | undefined;
      if (row) {
        to = row.email ?? null;
        items = Array.isArray(row.items) ? row.items : [];
        eta = row.eta_min ?? null;
        if (row.lang && (EMAIL_LOCALES as string[]).includes(row.lang)) lang = row.lang as EmailLocale;
        orderRow = row as TgOrder;
      }
    }
  }
  if (localeParam && (EMAIL_LOCALES as string[]).includes(localeParam)) lang = localeParam;

  const etaParam = url.searchParams.get("eta");
  if (etaParam && !Number.isNaN(Number(etaParam))) eta = Number(etaParam);
  const emailParam = url.searchParams.get("to");
  if (emailParam) to = emailParam;

  const { subject, html } = renderEmail(event, lang, { code: code || "—", items, eta });

  // Guziki + tekst dla Telegrama (kuchnia) — dobrane wg stanu wynikającego z event.
  const tgStatus = EVENT_TO_STATUS[event] ?? "pending";
  const replyMarkup = buildReplyMarkup(tgStatus, code || "—");
  const telegramText = buildCaption({ ...(orderRow ?? {}), code: code || "—", status: tgStatus });

  return Response.json({ ok: true, to, subject, html, code, lang, telegramText, replyMarkup });
}
