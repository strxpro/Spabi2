import type { Metadata, Viewport } from "next";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { DEFAULT_COLORS, textOf, type ColorKey } from "@/content/model";
import { DEFAULT_LOCALE, isLocale, localeFromCountry, localeFromLanguages, type Locale } from "@/i18n/config";
import { I18nProvider } from "@/i18n/I18nProvider";
import { MenuProvider } from "@/lib/MenuProvider";
import { ReservationProvider } from "@/lib/ReservationProvider";
import { GATE_COOKIE, gateCookieOk, loadSite } from "@/lib/siteServer";
import { PREVIEW } from "@/lib/supabaseConfig";

/**
 * Język już na serwerze, bez migania: zapisany wybór gościa, potem język jego telefonu, potem kraj, z którego się łączy.
 * Telefon jest przed krajem celowo: Polak na wakacjach w Santa Teresa łączy się z Włoch, a czytać chce po polsku.
 */
async function pickLocale(): Promise<Locale> {
  if (PREVIEW) return "it";
  const [jar, h] = await Promise.all([cookies(), headers()]);
  const saved = jar.get("spabinext-locale")?.value;
  if (saved && isLocale(saved)) return saved;
  const langs = (h.get("accept-language") ?? "").split(",").map((s) => s.split(";")[0].trim()).filter(Boolean);
  // kraj podaje sam Vercel w nagłówku, nie pytamy o lokalizację i nie wysyłamy IP nigdzie dalej
  return localeFromLanguages(langs) ?? localeFromCountry(h.get("x-vercel-ip-country")) ?? DEFAULT_LOCALE;
}

export async function generateMetadata(): Promise<Metadata> {
  const [site, locale] = await Promise.all([loadSite(), pickLocale()]);
  const title = textOf(site.content, "meta.title", locale);
  const description = textOf(site.content, "meta.description", locale);
  return {
    metadataBase: new URL("https://www.spabinext.com"),
    title,
    description,
    openGraph: { title, description, type: "website", locale, siteName: "Spabi Next", images: ["/img/og.jpg"] },
    icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
    robots: site.gate ? { index: false } : undefined,
  };
}

export const viewport: Viewport = { themeColor: "#000000", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [site, locale] = await Promise.all([loadSite(), pickLocale()]);
  // zamknięta strona: do przeglądarki nie trafia nawet menu
  const shut = !PREVIEW && site.gate && !gateCookieOk((await cookies()).get(GATE_COOKIE)?.value);
  const initial = shut ? { ...site, menu: [] } : site;
  const style = Object.fromEntries(
    (Object.keys(DEFAULT_COLORS) as ColorKey[]).filter((k) => site.content.colors?.[k]).map((k) => [`--color-${k}`, site.content.colors![k]!])
  ) as React.CSSProperties;
  return (
    <html lang={locale} style={style} suppressHydrationWarning>
      <body>
        <I18nProvider initial={locale}>
          <MenuProvider initial={initial}>
            <ReservationProvider>{children}</ReservationProvider>
          </MenuProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
