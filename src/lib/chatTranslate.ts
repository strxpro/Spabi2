import "server-only";
import { normalizeLang, type ChatLang } from "@/lib/chatLang";

/**
 * Serwerowe tłumaczenie przez darmowy endpoint Google (gtx) — jak /api/translate.
 * `translateToItalian` (wiadomość klienta → włoski, wykrywa też język źródłowy).
 * `translateFromItalian` (odpowiedź admina IT → język klienta).
 */

type GtxResult = { text: string; detected: ChatLang | null };

async function gtx(text: string, sl: string, tl: string): Promise<GtxResult | null> {
  const url =
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=" +
    encodeURIComponent(sl) +
    "&tl=" +
    encodeURIComponent(tl) +
    "&dt=t&q=" +
    encodeURIComponent(text.slice(0, 1500));
  try {
    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
    if (!r.ok) return null;
    const data = (await r.json()) as unknown;
    let out = "";
    if (Array.isArray(data) && Array.isArray(data[0])) {
      for (const seg of data[0] as unknown[]) {
        if (Array.isArray(seg) && typeof seg[0] === "string") out += seg[0];
      }
    }
    // wykryty język źródłowy: data[2] w odpowiedzi gtx
    const detectedRaw = Array.isArray(data) && typeof (data as unknown[])[2] === "string" ? String((data as unknown[])[2]) : null;
    if (!out) return null;
    return { text: out, detected: detectedRaw ? normalizeLang(detectedRaw) : null };
  } catch {
    return null;
  }
}

/** Wiadomość klienta → włoski (dla obsługi). Zwraca tekst IT + wykryty język klienta. */
export async function translateToItalian(text: string): Promise<{ it: string; detected: ChatLang | null }> {
  const res = await gtx(text, "auto", "it");
  if (!res) return { it: text, detected: null }; // fallback — nie gubimy wiadomości
  return { it: res.text, detected: res.detected };
}

/** Odpowiedź admina (IT) → język klienta. `null` = błąd tłumaczenia (przerwij wysyłkę). */
export async function translateFromItalian(text: string, lang: ChatLang): Promise<string | null> {
  if (lang === "it") return text;
  const res = await gtx(text, "it", lang);
  return res ? res.text : null;
}
