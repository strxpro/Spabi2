import { adminClient, isAuthorized } from "@/lib/adminServer";

/** Zdjęcie z panelu → publiczny bucket „media" (ten sam, z którego korzysta bot). Zwraca adres. */
export const dynamic = "force-dynamic";

const TYPES: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" };

export async function POST(request: Request) {
  if (!isAuthorized(request.headers.get("x-admin-secret"))) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });
  const file = (await request.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return Response.json({ ok: false, error: "no-file" }, { status: 400 });
  const ext = TYPES[file.type];
  if (!ext) return Response.json({ ok: false, error: "formato non supportato" }, { status: 415 });
  if (file.size > 4_000_000) return Response.json({ ok: false, error: "foto troppo grande" }, { status: 413 });
  const key = `sito/${Date.now()}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const up = await db.storage.from("media").upload(key, await file.arrayBuffer(), { contentType: file.type, cacheControl: "31536000" });
  if (up.error) return Response.json({ ok: false, error: up.error.message }, { status: 500 });
  return Response.json({ ok: true, url: db.storage.from("media").getPublicUrl(key).data.publicUrl });
}
