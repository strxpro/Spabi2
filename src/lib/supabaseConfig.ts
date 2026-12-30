/**
 * Adres bazy i klucz PUBLICZNY (publishable) — ten sam, który i tak widać w przeglądarce.
 * Dostęp ogranicza RLS w bazie. Sekrety (service_role, tokeny) są tylko w zmiennych środowiskowych.
 */
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://gesncepevspjjmvntxlu.supabase.co";
export const SUPABASE_PUBLIC_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_7uooWaYRLy-hAH7Y0LcEQg_c4Ewy9Qc";
/** Podgląd offline (bez serwera i bazy). */
export const PREVIEW = process.env.NEXT_PUBLIC_PREVIEW === "1";
/** Wersja demo dla klienta: pełny serwer, ale własna pamięć zamiast bazy lokalu (src/lib/demo). */
export const DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
