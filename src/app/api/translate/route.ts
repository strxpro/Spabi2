/**
 * Tłumaczenie tekstu recenzji na dowolny język (serwerowo → bez CORS).
 * Używa darmowego, publicznego endpointu Google (gtx) z auto-detekcją języka.
 * POST { text, to } → { ok, text }
 */

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { text, to } = await request.json();
    if (!text || !to) {
      return Response.json({ ok: false, error: "missing-params" }, { status: 400 });
    }
    const url =
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=" +
      encodeURIComponent(String(to)) +
      "&dt=t&q=" +
      encodeURIComponent(String(text).slice(0, 1500));

    const r = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
    if (!r.ok) return Response.json({ ok: false, error: "upstream" }, { status: 502 });
    const data = (await r.json()) as unknown;

    // format: [[[ "przetlumaczony fragment", "oryginal", ...], ...], ...]
    let translated = "";
    if (Array.isArray(data) && Array.isArray(data[0])) {
      for (const seg of data[0] as unknown[]) {
        if (Array.isArray(seg) && typeof seg[0] === "string") translated += seg[0];
      }
    }
    return Response.json({ ok: true, text: translated || String(text) });
  } catch {
    return Response.json({ ok: false, error: "failed" }, { status: 500 });
  }
}
