import { adminClient } from "@/lib/adminServer";

/**
 * Sprawdza 5-cyfrowy kod weryfikacyjny.
 * POST { email, code } → { ok, verified }
 */

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let email = "";
  let code = "";
  try {
    const body = (await request.json()) as { email?: string; code?: string };
    email = String(body.email ?? "").trim().slice(0, 160);
    code = String(body.code ?? "").trim().slice(0, 10);
  } catch {
    return Response.json({ ok: false, error: "bad-json" }, { status: 400 });
  }
  if (!email || !code) return Response.json({ ok: false, error: "missing" }, { status: 400 });

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data, error } = await db
    .from("email_codes")
    .select("id, code, expires_at, verified")
    .eq("email", email)
    .order("created_at", { ascending: false })
    .limit(1);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  const row = data?.[0] as { id: number; code: string; expires_at: string } | undefined;
  const valid = !!row && row.code === code && new Date(row.expires_at).getTime() > Date.now();

  if (valid) {
    await db.from("email_codes").update({ verified: true }).eq("id", row!.id);
  }
  return Response.json({ ok: true, verified: valid });
}
