import type { Metadata } from "next";
import DevPanel from "./DevPanel";

/**
 * SUPER PANEL dewelopera — ukryta podstrona /strx (nigdzie niepodlinkowana).
 * Hasło: DEV_PANEL_SECRET (gdy brak — działa ORDER_ADMIN_SECRET).
 * Wszystkie funkcje strony włączane/wyłączane jednym guzikiem.
 */

export const metadata: Metadata = {
  title: "strX",
  robots: { index: false, follow: false }, // nie indeksować — panel prywatny
};

export default function StrxPage() {
  return <DevPanel />;
}
