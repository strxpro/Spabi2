import "server-only";

/**
 * Cienka warstwa nad Telegram Bot API (bez bibliotek — zwykły fetch).
 * Token: TELEGRAM_BOT_TOKEN (ten sam bot co w scenariuszach Make).
 *
 * Wiadomości idą w trybie HTML (pogrubienia <b>, kursywa <i>) — czytelniej
 * niż goły tekst. Gdy AI wyprodukuje niepoprawny HTML, Telegram odrzuci
 * wiadomość, więc wtedy wysyłamy ją ponownie jako zwykły tekst bez tagów.
 */

const API = () => `https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}`;

export function telegramConfigured(): boolean {
  return Boolean(process.env.TELEGRAM_BOT_TOKEN);
}

type TgResult<T> = { ok: boolean; result?: T; description?: string };

async function call<T = unknown>(method: string, body: Record<string, unknown>): Promise<TgResult<T>> {
  if (!telegramConfigured()) return { ok: false, description: "no token" };
  try {
    const r = await fetch(`${API()}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = (await r.json()) as TgResult<T>;
    if (!j.ok) console.error(`[telegram] ${method}:`, j.description);
    return j;
  } catch (e) {
    console.error(`[telegram] ${method} failed`, e);
    return { ok: false, description: String(e) };
  }
}

/** Telegram tnie wiadomości > 4096 znaków — dzielimy po akapitach. */
function chunks(text: string, max = 3900): string[] {
  if (text.length <= max) return [text];
  const out: string[] = [];
  let buf = "";
  for (const part of text.split("\n")) {
    if (buf && (buf + "\n" + part).length > max) {
      out.push(buf);
      buf = part;
    } else buf = buf ? `${buf}\n${part}` : part;
  }
  if (buf) out.push(buf);
  const hard: string[] = [];
  for (const c of out) for (let i = 0; i < c.length; i += max) hard.push(c.slice(i, i + max));
  return hard;
}

/** Zamienia znaki specjalne HTML (dla tekstów spoza AI: nazwy, opinie klientów). */
export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const stripTags = (s: string) =>
  s.replace(/<\/?(b|i|u|s|code|pre|blockquote)>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

export type InlineButton = { text: string; callback_data: string } | { text: string; url: string };
export type Markup =
  | { inline_keyboard: InlineButton[][] }
  | { keyboard: { text: string }[][]; resize_keyboard?: boolean; one_time_keyboard?: boolean; is_persistent?: boolean; input_field_placeholder?: string }
  | { remove_keyboard: true };

/** Wysyła wiadomość (HTML). `markup` dołączamy do OSTATNIEGO kawałka. */
export async function sendText(chatId: number | string, text: string, markup?: Markup) {
  const parts = chunks(text);
  for (let i = 0; i < parts.length; i++) {
    const extra = i === parts.length - 1 && markup ? { reply_markup: markup } : {};
    const r = await call("sendMessage", {
      chat_id: chatId,
      text: parts[i],
      parse_mode: "HTML",
      link_preview_options: { is_disabled: true },
      ...extra,
    });
    if (!r.ok && /parse|entit|tag/i.test(r.description ?? "")) {
      await call("sendMessage", { chat_id: chatId, text: stripTags(parts[i]), link_preview_options: { is_disabled: true }, ...extra });
    }
  }
}

export function sendTyping(chatId: number | string, action: "typing" | "upload_photo" = "typing") {
  return call("sendChatAction", { chat_id: chatId, action });
}

export function answerCallback(id: string, text?: string) {
  return call("answerCallbackQuery", { callback_query_id: id, text, show_alert: false });
}

export function editMarkup(chatId: number | string, messageId: number, markup?: Markup) {
  return call("editMessageReplyMarkup", { chat_id: chatId, message_id: messageId, reply_markup: markup ?? { inline_keyboard: [] } });
}

export async function editText(chatId: number | string, messageId: number, text: string, markup?: Markup) {
  const r = await call("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    link_preview_options: { is_disabled: true },
    ...(markup ? { reply_markup: markup } : {}),
  });
  return r.ok;
}

/** Pobiera plik z Telegrama (zdjęcie / głosówka) jako bajty. */
export async function downloadFile(fileId: string): Promise<{ bytes: ArrayBuffer; path: string } | null> {
  const f = await call<{ file_path?: string }>("getFile", { file_id: fileId });
  const path = f.result?.file_path;
  if (!path) return null;
  const r = await fetch(`https://api.telegram.org/file/bot${process.env.TELEGRAM_BOT_TOKEN}/${path}`);
  if (!r.ok) return null;
  return { bytes: await r.arrayBuffer(), path };
}

export function setWebhook(url: string, secret: string) {
  return call("setWebhook", {
    url,
    secret_token: secret,
    allowed_updates: ["message", "edited_message", "callback_query"],
    drop_pending_updates: false,
  }).then((r) => r.ok);
}

export function getWebhookInfo() {
  return call("getWebhookInfo", {}).then((r) => r.result ?? null);
}

export function setCommands() {
  return call("setMyCommands", {
    commands: [
      { command: "menu", description: "Pannello rapido con i pulsanti" },
      { command: "stato", description: "Interruttori del sito (tocca per cambiare)" },
      { command: "oggi", description: "Report di oggi" },
      { command: "start", description: "Cosa sai fare?" },
      { command: "dimentica", description: "Azzera la conversazione" },
    ],
  });
}

/** Czaty, które mogą sterować botem (grupa kuchni + prywatne czaty właściciela). */
export function adminChatIds(): Set<string> {
  const raw = process.env.TELEGRAM_ADMIN_CHAT_IDS || process.env.TELEGRAM_CHAT_ID || "";
  return new Set(raw.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean));
}

/** Główny czat na powiadomienia (pierwszy z listy). */
export function notifyChatId(): string | null {
  return process.env.TELEGRAM_NOTIFY_CHAT_ID || [...adminChatIds()][0] || null;
}
