import { cookies } from "next/headers";
import { GATE_COOKIE, gatePasswordOk, gateToken } from "@/lib/siteServer";

/** Wejście na zablokowaną stronę. Poprawne hasło → ciasteczko niedostępne dla skryptów. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const { password } = (await request.json().catch(() => ({}))) as { password?: string };
  if (!gatePasswordOk(String(password ?? ""))) {
    await new Promise((r) => setTimeout(r, 600)); // zgadywanie hasła ma być powolne
    return Response.json({ ok: false }, { status: 401 });
  }
  (await cookies()).set(GATE_COOKIE, gateToken(), { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return Response.json({ ok: true });
}
