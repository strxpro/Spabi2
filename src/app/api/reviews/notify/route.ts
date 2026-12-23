import { adminClient } from "@/lib/adminServer";
import { notifyAdmins } from "@/lib/bot/notify";
import { esc } from "@/lib/bot/telegram";

/**
 * „Nowa opinia na stronie" → powiadomienie na Telegramie (bot).
 * POST { id } — publiczne (strona woła zaraz po dodaniu opinii), więc treść
 * czytamy z bazy, a powiadamiamy tylko o ŚWIEŻEJ opinii i tylko raz
 * (kolumna `notified`). Nikt nie zaspamuje czatu podając stare id.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let id = NaN;
  try {
    id = Number(((await request.json()) as { id?: number }).id);
  } catch {
    /* zły JSON */
  }
  if (!Number.isFinite(id)) return Response.json({ ok: false }, { status: 400 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data } = await db
    .from("reviews")
    .select("id, author, rating, body, created_at, notified")
    .eq("id", id)
    .limit(1);
  const r = data?.[0] as { id: number; author: string; rating: number; body: string; created_at: string; notified: boolean } | undefined;
  if (!r || r.notified || Date.now() - new Date(r.created_at).getTime() > 10 * 60_000) {
    return Response.json({ ok: true, skipped: true });
  }
  await db.from("reviews").update({ notified: true }).eq("id", id);
  const sent = await notifyAdmins(
    [
      `<b>⭐ Nuova recensione sul sito</b>  ${"★".repeat(r.rating)}${"☆".repeat(5 - r.rating)}`,
      ``,
      `👤 <b>${esc(r.author)}</b>`,
      `«${esc(r.body)}»`,
      ``,
      `<i>Per nasconderla: «nascondi la recensione ${r.id}» oppure ⭐ Recensioni.</i>`,
    ].join("\n")
  );
  return Response.json({ ok: true, sent });
}
