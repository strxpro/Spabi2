import "server-only";
import { randomBytes } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isLocale, type Locale } from "@/i18n/config";
import { DEMO } from "@/lib/supabaseConfig";
import { writeState } from "@/lib/demo/store";
import { canMail, codeMail, sendMail } from "@/lib/mail";

/** Wspólne części czatu, newslettera i liczników. */

export const EMAIL = /^[^@\s]{1,64}@[^@\s]+\.[^@\s]{2,}$/;
export const newToken = () => randomBytes(18).toString("base64url");
export const langOf = (v: unknown): Locale => (typeof v === "string" && isLocale(v) ? v : "it");
export const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Adres strony, z którego przyszło zapytanie (za Vercelem protokół jest w nagłówku). */
export const originOf = (r: Request) => {
  const u = new URL(r.url);
  const host = r.headers.get("x-forwarded-host") ?? r.headers.get("host") ?? u.host;
  const proto = r.headers.get("x-forwarded-proto") ?? (/^(localhost|127\.)/.test(host) ? "http" : "https");
  return `${proto}://${host}`;
};

/** Hamulec na automaty: tyle zapytań na minutę z jednego adresu (pamięć tej instancji). */
const seen = new Map<string, number[]>();
export function tooFast(r: Request, name: string, max: number): boolean {
  const ip = (r.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const k = `${name}:${ip}`;
  const now = Date.now();
  const l = (seen.get(k) ?? []).filter((x) => now - x < 60_000);
  l.push(now);
  seen.set(k, l);
  if (seen.size > 5000) seen.clear();
  return l.length > max;
}

/** Kod na e-mail. Gdy strona nie ma jeszcze skrzynki (demo), kod wraca do pokazania na ekranie. */
export async function sendCode(db: SupabaseClient, origin: string, email: string, lang: Locale): Promise<{ ok: boolean; demo?: string; error?: string }> {
  const { data } = await db.from("email_codes").select("created_at").eq("email", email).order("created_at", { ascending: false }).limit(1);
  const last = data?.[0]?.created_at as string | undefined;
  if (last && Date.now() - Date.parse(last) < 20_000) return { ok: false, error: "wait" };
  const code = String(10000 + (randomBytes(4).readUInt32BE() % 90000));
  const { error } = await db.from("email_codes").insert({ email, code, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() });
  if (error) return { ok: false, error: "db" };
  const ok = await sendMail(db, email, codeMail(origin, lang, code));
  if (DEMO && !canMail()) return { ok: true, demo: code };
  return ok ? { ok } : { ok: false, error: "mail" };
}

/** Pięć prób na kod, potem trzeba poprosić o nowy. */
const tries = new Map<string, number>();
export async function checkCode(db: SupabaseClient, email: string, code: string): Promise<boolean> {
  const { data } = await db.from("email_codes").select("id,code,expires_at,verified").eq("email", email).order("created_at", { ascending: false }).limit(1);
  const row = data?.[0] as { id: number; code: string; expires_at: string; verified: boolean } | undefined;
  if (!row || row.verified || Date.parse(row.expires_at) < Date.now()) return false;
  const k = String(row.id);
  tries.set(k, (tries.get(k) ?? 0) + 1);
  if (tries.get(k)! > 5) return false;
  if (row.code !== code.replace(/\D/g, "")) return false;
  await db.from("email_codes").update({ verified: true }).eq("id", row.id);
  return true;
}

const KEY = /^(view|lang:[a-z]{2}|from:[A-Z]{2}|dev:(phone|tablet|desk)|sec:[a-z]{2,12}|cta:[a-z]{2,10}|chat:(open|msg|mail|tip|tipopen|tipoff)|news:(on|off)|dish:.{1,80}|ord:[a-z]{2,10})$/;
export const goodKeys = (v: unknown): string[] => (Array.isArray(v) ? v : []).filter((k): k is string => typeof k === "string" && KEY.test(k)).slice(0, 40);

/** Liczniki dzienne: sama nazwa zdarzenia, bez żadnych danych o osobie. */
export async function bump(db: SupabaseClient, keys: string[]) {
  if (!keys.length) return;
  if (!DEMO) {
    await db.rpc("bump_counters", { keys });
    return;
  }
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
  await writeState((s) => {
    const T = (s.t.site_counters ??= []);
    for (const key of keys) {
      const r = T.find((x) => x.day === day && x.key === key);
      if (r) r.n = Number(r.n) + 1;
      else T.push({ day, key, n: 1 });
    }
  });
}
