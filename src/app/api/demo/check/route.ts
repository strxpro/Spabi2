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
  // PRÓBA: tymczasowo, do sprawdzenia jakości
  const q = new URL(request.url).searchParams;
  if (q.get("ask")) await time("guest", async () => { const { answer } = await import("@/lib/guest/brain"); const { loadSite } = await import("@/lib/siteServer"); const { langOf } = await import("@/lib/guest/core"); const a = await answer({ site: await loadSite(), lang: langOf(q.get("lang")), section: "menu", history: [], text: q.get("ask")!.slice(0, 500) }); return { ...a, dishes: a.dishes.map((d) => d.name) }; });
  if (q.get("plan")) await time("plan", async () => { const { runAgent, closePending } = await import("@/lib/bot/agent"); const { adminClient } = await import("@/lib/adminServer"); const db = adminClient()!; const r = await runAgent({ db, chatId: -99, origin: new URL(request.url).origin, text: q.get("plan")!.slice(0, 3000) }); await closePending(db, -99, "CANCELLED"); await db.from("bot_messages").delete().eq("chat_id", -99); return { text: r.text.slice(0, 600), items: r.items?.map((i) => ({ t: i.title, k: i.kind, s: i.sub, w: i.warn, f: Object.fromEntries(i.fields.filter((f) => f.value !== f.old && f.value).map((f) => [f.k, f.value])) })) }; });
  return Response.json(out);
}
