import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { better, markOf, type Mark } from "./mark";
import { SEED, seed, type State } from "./store";

/**
 * PAMIĘĆ DEMO BEZ BAZY I BEZ PŁATNEGO MAGAZYNU. Żyje w jednej małej funkcji (/api/demo/mem), reszta strony pyta ją po HTTP.
 * Funkcja może się wyłączyć, gdy nikt nie zagląda. Wtedy dane oddaje jej pierwszy, kto ma kopię:
 * inna funkcja strony albo telefon właściciela z otwartym panelem (src/components/admin/app/keep.ts).
 */
type File = { type: string; body: ArrayBuffer };
type Box = { s?: State; files: Map<string, File> };
const G = globalThis as unknown as { __spabiMem?: Box };
const M: Box = (G.__spabiMem ??= { files: new Map() });
const ROOM = 60_000_000;

export const memKeyOk = (k: string | null) => {
  const want = process.env.DEMO_KEY;
  if (!want || !k) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(k), h(want));
};

const read = (raw: string | null): Mark | null => {
  try {
    return raw ? markOf(JSON.parse(raw) as Mark) : null;
  } catch {
    return null;
  }
};

export function memGet(known: string | null): Response {
  const k = read(known);
  if (k && M.s && k.tag === M.s.tag) return new Response(null, { status: 304 });
  // pytający ma nowszą kopię niż ja (dopiero wstałem): niech ją odda
  if (k && (M.s ? better(k, markOf(M.s)) : k.v === SEED)) return new Response(null, { status: 409 });
  M.s ??= seed();
  return Response.json(M.s);
}

export async function memPut(request: Request): Promise<Response> {
  const s = (await request.json().catch(() => null)) as State | null;
  if (!s || s.v !== SEED || typeof s.t !== "object") return new Response(null, { status: 400 });
  const base = read(request.headers.get("x-base"));
  const now = M.s && markOf(M.s);
  const ok = !now || (base ? base.tag === now.tag || better(base, now) : better(markOf(s), now));
  if (!ok) return new Response(null, { status: 412 });
  M.s = s;
  return new Response(null, { status: 204 });
}

export function fileGet(key: string): Response {
  const f = M.files.get(key);
  return f ? new Response(f.body, { headers: { "content-type": f.type } }) : new Response(null, { status: 404 });
}

export async function filePut(key: string, request: Request): Promise<Response> {
  M.files.delete(key);
  M.files.set(key, { type: request.headers.get("content-type") ?? "image/jpeg", body: await request.arrayBuffer() });
  let sum = 0;
  for (const f of M.files.values()) sum += f.body.byteLength;
  for (const [k, f] of M.files) {
    if (sum <= ROOM) break;
    M.files.delete(k);
    sum -= f.body.byteLength;
  }
  return new Response(null, { status: 204 });
}
