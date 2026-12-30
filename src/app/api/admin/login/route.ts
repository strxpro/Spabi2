import { adminClient, adminSession, isAuthorized } from "@/lib/adminServer";
import { str, tooFast } from "@/lib/guest/core";

/**
 * Wejście do panelu. { password } albo { link } (jednorazowy, z Telegrama).
 * Telefon dostaje klucz sesji, nigdy samo hasło; zmiana hasła na serwerze unieważnia wszystkie sesje.
 */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (tooFast(request, "login", 8)) return Response.json({ ok: false, error: "slow" }, { status: 429 });
  const b = (await request.json().catch(() => ({}))) as { password?: unknown; link?: unknown };
  if (typeof b.link === "string") {
    const db = adminClient();
    const token = str(b.link, 80);
    if (!db || !token) return Response.json({ ok: false, error: "link" }, { status: 401 });
    // „używam i sprawdzam" w jednym kroku: drugie wejście z tym samym linkiem już nie zadziała
    const { data } = await db.from("admin_links").update({ used_at: new Date().toISOString() }).eq("token", token).is("used_at", null).gt("expires_at", new Date().toISOString()).select("token");
    return data?.length ? Response.json({ ok: true, session: adminSession() }) : Response.json({ ok: false, error: "link" }, { status: 401 });
  }
  return isAuthorized(str(b.password, 200)) ? Response.json({ ok: true, session: adminSession() }) : Response.json({ ok: false, error: "password" }, { status: 401 });
}
