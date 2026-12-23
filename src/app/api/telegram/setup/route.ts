import { isAuthorized } from "@/lib/adminServer";
import { getWebhookInfo, setCommands, setWebhook, telegramConfigured } from "@/lib/bot/telegram";

/**
 * Jednorazowe podpięcie bota: otwórz w przeglądarce
 *   https://spabinext.com/api/telegram/setup?secret=<hasło admina>
 * → Telegram zaczyna wysyłać aktualizacje do /api/telegram/webhook (a my
 * przekazujemy przyciski zamówień dalej do Make), ustawia też menu komend.
 * ?info=1 → tylko podgląd obecnego webhooka.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const u = new URL(request.url);
  if (!isAuthorized(u.searchParams.get("secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  if (!telegramConfigured()) return Response.json({ ok: false, error: "missing TELEGRAM_BOT_TOKEN" }, { status: 500 });
  if (u.searchParams.get("info")) return Response.json({ ok: true, webhook: await getWebhookInfo() });

  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) return Response.json({ ok: false, error: "missing TELEGRAM_WEBHOOK_SECRET" }, { status: 500 });
  const hook = `${u.origin}/api/telegram/webhook`;
  const set = await setWebhook(hook, secret);
  await setCommands();
  return Response.json({ ok: Boolean(set), webhook: hook, info: await getWebhookInfo() });
}
