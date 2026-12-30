import { createHash } from "node:crypto";
import { cookies } from "next/headers";
import { GATE_COOKIE, gateCookieOk, loadSite } from "@/lib/siteServer";

/**
 * Stan strony dla otwartych kart, gdy nie ma bazy z podglądem na żywo (demo).
 * Karta pyta co kilka sekund; gdy nic się nie zmieniło, dostaje puste 304.
 */
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const site = await loadSite();
  const shut = site.gate && !gateCookieOk((await cookies()).get(GATE_COOKIE)?.value);
  const body = JSON.stringify(shut ? { ...site, menu: [] } : site);
  const etag = `"${createHash("sha1").update(body).digest("base64url")}"`;
  const head = { etag, "cache-control": "no-store", "content-type": "application/json" };
  if (request.headers.get("if-none-match") === etag) return new Response(null, { status: 304, headers: head });
  return new Response(body, { headers: head });
}
