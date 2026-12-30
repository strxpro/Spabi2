import { aiConfigured, chat } from "@/lib/bot/groq";
import { demoEtag, readState, writeState } from "@/lib/demo/store";
import { DEMO } from "@/lib/supabaseConfig";

/** Przegląd wersji demo: czy pamięć przyjmuje zapis i czy odpowiada AI. Bez żadnych tajnych danych. */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  if (!DEMO) return new Response(null, { status: 404 });
  const out: Record<string, unknown> = {};
  const time = async (name: string, f: () => Promise<unknown>) => {
    const t = performance.now();
    try {
      out[name] = { ok: true, value: await f(), ms: Math.round(performance.now() - t) };
    } catch (e) {
      out[name] = { ok: false, error: e instanceof Error ? `${e.name}: ${e.message}`.slice(0, 300) : String(e) };
    }
  };
  await time("read", async () => Object.fromEntries(Object.entries((await readState(true)).t).map(([k, v]) => [k, v.length])));
  await time("write", () => writeState((s) => ((s.t.site_counters ??= []), s.seq)));
  out.etag = demoEtag();
  await time("write2", () => writeState((s) => s.seq));
  if (new URL(request.url).searchParams.has("ai"))
    await time("ai", async () => ((await aiConfigured()) ? (await chat({ kind: "text", messages: [{ role: "user", content: "Rispondi solo: ok" }], maxTokens: 200 })).content : "brak"));
  return Response.json(out);
}
