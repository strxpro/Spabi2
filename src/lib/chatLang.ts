/** Normalizacja języka konwersacji do jednego z 6 wspieranych. */
export const CHAT_LANGS = ["it", "pl", "en", "es", "fr", "de"] as const;
export type ChatLang = (typeof CHAT_LANGS)[number];

export function normalizeLang(raw: string | null | undefined): ChatLang {
  const v = (raw ?? "").slice(0, 2).toLowerCase();
  return (CHAT_LANGS as readonly string[]).includes(v) ? (v as ChatLang) : "en";
}
