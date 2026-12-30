import { isAuthorized } from "@/lib/adminServer";
import { markOf } from "@/lib/demo/mark";
import { putFile, readState, restore, type State } from "@/lib/demo/store";
import { DEMO } from "@/lib/supabaseConfig";

/** Kopia demo w telefonie właściciela: panel ją pobiera, a gdy strona zacznie od nowa, oddaje. */
export const dynamic = "force-dynamic";

const shut = (r: Request) => !DEMO || !isAuthorized(r.headers.get("x-admin-secret"));
const no = () => Response.json({ ok: false }, { status: 401 });

export async function GET(request: Request) {
  if (shut(request)) return no();
  const s = await readState(true);
  return Response.json(new URL(request.url).searchParams.has("mark") ? { ok: true, mark: markOf(s) } : { ok: true, state: s });
}

export async function POST(request: Request) {
  if (shut(request)) return no();
  const s = (await request.json().catch(() => null)) as State | null;
  const good = s && typeof s.t === "object" && s.t && Object.values(s.t).every(Array.isArray);
  return Response.json({ ok: good ? await restore(s) : false });
}

export async function PUT(request: Request) {
  if (shut(request)) return no();
  const key = new URL(request.url).searchParams.get("file") ?? "";
  const type = request.headers.get("content-type") ?? "";
  if (!/^[\w./-]{3,160}$/.test(key) || key.includes("..") || !/^image\/(webp|jpeg|png)$/.test(type)) return Response.json({ ok: false }, { status: 400 });
  await putFile(key, await request.arrayBuffer(), type);
  return Response.json({ ok: true });
}
