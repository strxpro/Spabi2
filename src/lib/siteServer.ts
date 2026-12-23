import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { PREVIEW, SUPABASE_PUBLIC_KEY, SUPABASE_URL } from "./supabaseConfig";
import { FALLBACK, toState, type DbCat, type DbItem, type DbSetting, type SiteState } from "./site";

/** Dane strony po stronie serwera: Google i gość dostają gotowe menu bez czekania na JS. */
export async function loadSite(): Promise<SiteState> {
  if (PREVIEW) return FALLBACK;
  const get = async <T,>(q: string, revalidate: number): Promise<T | null> => {
    try {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, {
        headers: { apikey: SUPABASE_PUBLIC_KEY },
        signal: AbortSignal.timeout(3500),
        ...(revalidate ? { next: { revalidate } } : { cache: "no-store" as const }),
      });
      return r.ok ? ((await r.json()) as T) : null;
    } catch {
      return null; // baza chwilowo nie odpowiada → wbudowana karta, strona działa dalej
    }
  };
  const [settings, cats, items] = await Promise.all([
    get<DbSetting[]>("site_settings?select=key,value", 0), // blokada strony musi działać od razu
    get<DbCat[]>("menu_categories?select=*&order=sort", 30),
    get<DbItem[]>("menu_items?select=*&order=sort", 30),
  ]);
  return toState(settings, cats, items);
}

export const GATE_COOKIE = "spabi-gate";

/** Hasło bramki = hasło panelu. Sprawdzane WYŁĄCZNIE na serwerze, nigdy nie trafia do przeglądarki. */
const gateSecret = () => process.env.SITE_GATE_PASSWORD || process.env.ORDER_ADMIN_SECRET || "";
export const gateToken = () => {
  const s = gateSecret();
  return s ? createHash("sha256").update(`spabi-gate:${s}`).digest("hex") : "";
};
const same = (a: string, b: string) => {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
};
export const gatePasswordOk = (p: string) => Boolean(gateSecret()) && same(p, gateSecret());
export const gateCookieOk = (v: string | undefined) => Boolean(v) && Boolean(gateToken()) && same(v!, gateToken());
