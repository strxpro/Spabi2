import { adminClient } from "@/lib/adminServer";
import { EMAIL, langOf, originOf, sendCode, str, tooFast } from "@/lib/guest/core";

/** Kod na e-mail, żeby rozmowa mogła trwać dalej i dała się odnaleźć na innym telefonie. */
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (tooFast(request, "code", 5)) return Response.json({ ok: false, error: "slow" }, { status: 429 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-db" }, { status: 503 });
  const b = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = str(b.email, 120).toLowerCase();
  if (!EMAIL.test(email)) return Response.json({ ok: false, error: "bad-email" }, { status: 400 });
  const r = await sendCode(db, originOf(request), email, langOf(b.lang));
  return Response.json(r, { status: r.ok ? 200 : r.error === "wait" ? 429 : 503 });
}
