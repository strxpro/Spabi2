import { fileGet, filePut, memGet, memKeyOk, memPut } from "@/lib/demo/mem";
import { DEMO } from "@/lib/supabaseConfig";

/** Pamięć demo. Pyta o nią tylko sama strona (klucz DEMO_KEY na serwerze). */
export const dynamic = "force-dynamic";

const shut = (r: Request) => !DEMO || !memKeyOk(r.headers.get("x-demo-key"));
const file = (r: Request) => new URL(r.url).searchParams.get("file");

export async function GET(request: Request) {
  if (shut(request)) return new Response(null, { status: 404 });
  const f = file(request);
  return f ? fileGet(f) : memGet(request.headers.get("x-mark"));
}

export async function PUT(request: Request) {
  if (shut(request)) return new Response(null, { status: 404 });
  const f = file(request);
  return f ? filePut(f, request) : memPut(request);
}
