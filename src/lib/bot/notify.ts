import "server-only";
import { adminClient } from "@/lib/adminServer";
import { notifyChatId, sendText, telegramConfigured } from "./telegram";

/**
 * Powiadomienie od bota do obsługi (po włosku). Respektuje przełącznik
 * `notifications_enabled` z site_settings — „spegni le notifiche" w czacie.
 * Nigdy nie rzuca: powiadomienie to dodatek, nie może zepsuć zapisu.
 */
export async function notifyAdmins(text: string): Promise<boolean> {
  try {
    if (!telegramConfigured()) return false;
    const chat = notifyChatId();
    if (!chat) return false;
    const db = adminClient();
    if (db) {
      const { data } = await db.from("site_settings").select("value").eq("key", "notifications_enabled").limit(1);
      if (data?.[0] && data[0].value === false) return false;
    }
    await sendText(chat, text);
    return true;
  } catch (e) {
    console.error("[notify]", e);
    return false;
  }
}
