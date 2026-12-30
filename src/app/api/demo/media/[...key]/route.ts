import { getFile } from "@/lib/demo/store";
import { DEMO } from "@/lib/supabaseConfig";

/** Zdjęcia dodane w wersji demo (magazyn jest prywatny, więc podaje je strona). */
export async function GET(_: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const key = (await params).key.join("/");
  if (!DEMO || key.includes("..")) return new Response(null, { status: 404 });
  const f = await getFile(key);
  if (!f) return new Response(null, { status: 404 });
  return new Response(f.body, { headers: { "content-type": f.type, "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable", "x-content-type-options": "nosniff" } });
}
