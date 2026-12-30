import { adminClient } from "@/lib/adminServer";
import { bump, goodKeys, tooFast } from "@/lib/guest/core";

/** Liczniki do statystyk w panelu: same nazwy zdarzeń, bez ciasteczek i bez danych o osobie. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (tooFast(request, "hit", 40)) return new Response(null, { status: 204 });
  const db = adminClient();
  const b = (await request.json().catch(() => ({}))) as { keys?: unknown };
  const keys = goodKeys(b.keys);
  if (db && keys.length) {
    if (keys.includes("view")) {
      const from = request.headers.get("x-vercel-ip-country");
      if (from && /^[A-Z]{2}$/.test(from)) keys.push(`from:${from}`);
    }
    await bump(db, keys).catch(() => {});
  }
  return new Response(null, { status: 204 });
}
