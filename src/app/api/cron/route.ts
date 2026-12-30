import { adminClient } from "@/lib/adminServer";
import { ownerChat } from "@/lib/bot/agent";
import { notifyAdmins } from "@/lib/bot/notify";
import { getWebhookInfo, telegramConfigured } from "@/lib/bot/telegram";
import { buildReport, dayRange, readReport } from "@/lib/report";

/**
 * Co kwadrans (vercel.json): czy to już pora na raport ustawiony w panelu albo w rozmowie z botem.
 * Raport trafia na Telegram i do tej samej rozmowy w panelu. Na Telegram pisze tylko ta strona,
 * do której podpięty jest bot, więc stara i nowa wersja mogą działać obok siebie.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const cron = process.env.CRON_SECRET;
  if (cron && request.headers.get("authorization") !== `Bearer ${cron}`) return new Response("unauthorized", { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-db" }, { status: 503 });
  const cfg = await readReport(db);
  const now = new Date().toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" });
  const { ymd } = dayRange();
  const wd = new Date(`${ymd}T12:00:00Z`).getUTCDay();
  if (!cfg.on || !cfg.days.includes(wd) || now < cfg.time) return Response.json({ ok: true, skipped: "nie teraz" });
  const { data } = await db.from("site_settings").select("value").eq("key", "report_last").limit(1);
  if (data?.[0]?.value === ymd) return Response.json({ ok: true, skipped: "już wysłany" });
  await db.from("site_settings").upsert({ key: "report_last", value: ymd, updated_at: new Date().toISOString() });

  const html = await buildReport(db, undefined, cfg.parts);
  await db.from("bot_messages").insert({ chat_id: await ownerChat(db), role: "assistant", content: html.replace(/<[^>]+>/g, ""), meta: { html, kind: "report" } });
  if (!telegramConfigured()) return Response.json({ ok: true, sent: false });
  const bare = (h: string) => h.replace(/^www\./, "");
  const hook = ((await getWebhookInfo()) as { url?: string } | null)?.url;
  const mine = [new URL(request.url).host, process.env.VERCEL_PROJECT_PRODUCTION_URL ?? ""].map(bare);
  if (hook && !mine.includes(bare(new URL(hook).host))) return Response.json({ ok: true, skipped: "bot podpięty gdzie indziej" });
  return Response.json({ ok: true, sent: await notifyAdmins(html) });
}
