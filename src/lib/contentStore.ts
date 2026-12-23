import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cleanContent, mergeContent, type SiteContent } from "@/content/model";
import { LOCALES, type Locale } from "@/i18n/config";

/** Zapis treści strony. Baza trzyma tylko różnice, a poprzednia wersja zostaje jako kopia do cofnięcia. */

export async function readContent(db: SupabaseClient): Promise<SiteContent> {
  const { data } = await db.from("site_settings").select("value").eq("key", "site_content").limit(1);
  return cleanContent(data?.[0]?.value);
}

export async function patchContent(db: SupabaseClient, patch: Record<string, unknown>): Promise<{ content: SiteContent; error?: string }> {
  const { data, error: readErr } = await db.from("site_settings").select("value").eq("key", "site_content").limit(1);
  // przy błędzie odczytu nie zapisujemy: inaczej skasowalibyśmy wcześniejsze zmiany
  if (readErr) return { content: {}, error: readErr.message };
  const before = cleanContent(data?.[0]?.value);
  const content = cleanContent(mergeContent(before, patch));
  const now = new Date().toISOString();
  const { error } = await db.from("site_settings").upsert([
    { key: "site_content_prev", value: before, updated_at: now },
    { key: "site_content", value: content, updated_at: now },
  ]);
  return error ? { content: before, error: error.message } : { content };
}

export async function undoContent(db: SupabaseClient): Promise<{ content: SiteContent; error?: string }> {
  const { data } = await db.from("site_settings").select("value").eq("key", "site_content_prev").limit(1);
  const cur = await readContent(db);
  if (!data?.length) return { content: cur, error: "niente da annullare" };
  const content = cleanContent(data[0].value);
  const now = new Date().toISOString();
  const { error } = await db.from("site_settings").upsert([
    { key: "site_content", value: content, updated_at: now },
    { key: "site_content_prev", value: cur, updated_at: now },
  ]);
  return error ? { content: cur, error: error.message } : { content };
}

async function gtx(text: string, from: string, to: string): Promise<string | null> {
  try {
    const r = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`,
      { headers: { "user-agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(8000) }
    );
    if (!r.ok) return null;
    const j = (await r.json()) as unknown;
    if (!Array.isArray(j) || !Array.isArray(j[0])) return null;
    return (j[0] as unknown[]).map((s) => (Array.isArray(s) && typeof s[0] === "string" ? s[0] : "")).join("") || null;
  } catch {
    return null;
  }
}

/**
 * Jeden tekst → sześć języków. Chroni {zmienne} i zapis [[akcja|słowo]]:
 * tłumaczone jest samo słowo, akcja zostaje bez zmian.
 */
export async function translateAll(text: string, from: Locale = "it"): Promise<Partial<Record<Locale, string>>> {
  const acts: string[] = [];
  const vars: string[] = [];
  const safe = text
    .replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, a: string, w: string) => `<b${acts.push(a) - 1}>${w}</b>`)
    .replace(/\{\w+\}/g, (v) => `<i${vars.push(v) - 1}/>`);
  const out: Partial<Record<Locale, string>> = { [from]: text };
  await Promise.all(
    LOCALES.filter((l) => l !== from).map(async (l) => {
      const t = await gtx(safe, from, l);
      if (!t) return;
      const back = t
        .replace(/<\s*b\s*(\d+)\s*>\s*([\s\S]*?)\s*<\s*\/\s*b\s*\d*\s*>/gi, (_, i: string, w: string) => (acts[+i] ? `[[${acts[+i]}|${w}]]` : w))
        .replace(/<\s*i\s*(\d+)\s*\/?\s*>/gi, (_, i: string) => vars[+i] ?? "");
      if ((back.match(/\[\[/g) ?? []).length === acts.length && vars.every((v) => back.includes(v)) && !/<\s*\/?\s*[bi]\s*\d/i.test(back)) {
        out[l] = back;
        return;
      }
      // tłumacz zgubił znacznik → tłumaczymy kawałkami, przyciski i zmienne zostają na miejscu
      const parts = await Promise.all(
        text.split(/(\[\[[^\]]+\]\]|\{\w+\})/).map(async (p) => {
          if (!p.trim() || /^\{/.test(p) || !/\p{L}/u.test(p)) return p;
          const m = p.match(/^\[\[([^|\]]+)\|([^\]]+)\]\]$/);
          const src = m ? m[2] : p;
          const tr = await gtx(src.trim(), from, l);
          if (!tr) return null;
          const full = `${src.match(/^\s*/)![0]}${tr}${src.match(/\s*$/)![0]}`;
          return m ? `[[${m[1]}|${full}]]` : full;
        })
      );
      if (parts.every((p) => p !== null)) out[l] = parts.join("");
    })
  );
  return out;
}
