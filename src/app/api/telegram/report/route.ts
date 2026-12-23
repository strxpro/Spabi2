import { adminClient } from "@/lib/adminServer";
import { notifyAdmins } from "@/lib/bot/notify";
import { getWebhookInfo } from "@/lib/bot/telegram";
import { buildReport } from "@/lib/bot/tools";

/**
 * Wieczorny raport dnia na Telegram — odpalany przez Vercel Cron (vercel.json).
 * Wysyła tylko, gdy w site_settings `reports_enabled` ≠ false
 * („spegni il report serale" w czacie z botem).
 * Raport wysyła tylko ta strona, do której podpięty jest bot. Dzięki temu stara i nowa
 * wersja mogą działać obok siebie, a na Telegram i tak przychodzi jeden raport.
 * Vercel dokleja nagłówek Authorization: Bearer $CRON_SECRET.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cron = process.env.CRON_SECRET;
  if (cron && request.headers.get("authorization") !== `Bearer ${cron}`) {
    return new Response("unauthorized", { status: 401 });
  }
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const { data } = await db.from("site_settings").select("value").eq("key", "reports_enabled").limit(1);
  if (data?.[0]?.value === false) return Response.json({ ok: true, skipped: "reports off" });
  const bare = (h: string) => h.replace(/^www\./, "");
  const hook = ((await getWebhookInfo()) as { url?: string } | null)?.url;
  if (hook) {
    const mine = [new URL(request.url).host, process.env.VERCEL_PROJECT_PRODUCTION_URL ?? ""].map(bare);
    if (!mine.includes(bare(new URL(hook).host))) return Response.json({ ok: true, skipped: "bot podpięty gdzie indziej" });
  }
  const sent = await notifyAdmins(await buildReport(db));
  return Response.json({ ok: true, sent });
}
