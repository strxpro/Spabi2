import { dispatch } from "@/lib/dispatch";
import { adminClient, isAuthorized } from "@/lib/adminServer";
import { renderEmail, type EmailEvent } from "@/lib/emailTemplate";
import { buildCaption, buildReplyMarkup, STATUS_IT, type TgOrder } from "@/lib/telegramView";

/**
 * Ręczna zmiana statusu zamówienia z panelu admina.
 * POST { code, status } + nagłówek x-admin-secret (albo secret w ciele).
 * Zapis kluczem service_role (omija RLS).
 * Po zmianie odpala webhook Make (event:"status") → sync na Telegram + mail do
 * klienta w jego języku (admin → Telegram/klient).
 */

export const dynamic = "force-dynamic";

const ALLOWED = ["pending", "preparing", "ready", "done", "cancelled"] as const;

// status → zdarzenie e-maila (klient) i włoska etykieta (kuchnia/Telegram)
const STATUS_EMAIL: Record<string, EmailEvent | null> = {
  pending: null,
  preparing: "preparing",
  ready: "ready",
  cancelled: "cancelled",
  done: null,
};
// (STATUS_IT, buildCaption, buildReplyMarkup — wspólne w @/lib/telegramView)

export async function POST(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  let body: { code?: string; status?: string; secret?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!isAuthorized(secret) && !isAuthorized(body.secret ?? null)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const code = body.code;
  const status = body.status;
  if (!code || !status || !(ALLOWED as readonly string[]).includes(status)) {
    return Response.json({ ok: false, error: "Bad request" }, { status: 400 });
  }

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "Server not configured" }, { status: 500 });

  const patch: Record<string, unknown> = { status };
  if (status === "ready") patch.ready_at = new Date().toISOString();
  if (status === "done") patch.done_at = new Date().toISOString();

  const { data, error } = await db.from("orders").update(patch).eq("code", code).select().single();
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  // sync: powiadom Make (Telegram + mail do klienta w jego języku)
  {
    try {
      const row = data as { email?: string; lang?: string; items?: { name: string; qty: number; price?: string | null }[]; eta_min?: number } | null;
      const ev = STATUS_EMAIL[status];
      const lang = row?.lang ?? "en";
      let emailSubject: string | undefined;
      let emailHtml: string | undefined;
      if (ev) {
        const rendered = renderEmail(ev, lang, { code, items: Array.isArray(row?.items) ? row!.items : [], eta: row?.eta_min ?? null });
        emailSubject = rendered.subject;
        emailHtml = rendered.html;
      }
      await dispatch({
          event: "status",
          code,
          status,
          statusLabel: STATUS_IT[status] ?? status,
          email: row?.email ?? null,
          lang,
          telegramText: `🔔 Ordine #${code} → ${STATUS_IT[status] ?? status}`,
          emailSubject,
          emailHtml,
        });
    } catch {
      /* Make offline — status i tak zmieniony */
    }
  }

  // gotowe elementy dla Make: ładny tekst + guziki dla NOWEGO stanu
  const caption = buildCaption(data as TgOrder);
  const replyMarkup = buildReplyMarkup(status, code);

  return Response.json({ ok: true, order: data, telegramText: caption, replyMarkup });
}
