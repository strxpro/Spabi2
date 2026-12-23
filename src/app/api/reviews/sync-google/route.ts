import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Automatyczne pobranie najnowszych recenzji Google → baza danych.
 * Wywołuj codziennie (np. Vercel Cron) z sekretem:
 *   GET /api/reviews/sync-google?secret=ORDER_ADMIN_SECRET
 *
 * Wymaga zmiennych środowiskowych:
 *   GOOGLE_PLACES_API_KEY  — klucz Google Cloud (Places API)
 *   GOOGLE_PLACE_ID        — Place ID lokalu
 *
 * Uwaga: Places API zwraca maksymalnie ~5 recenzji (najnowsze). Nie duplikuje —
 * pomija recenzje, które już są w bazie (po autor + treść).
 */

export const dynamic = "force-dynamic";

type GReview = { author_name?: string; rating?: number; text?: string };

export async function GET(request: Request) {
  const secret = new URL(request.url).searchParams.get("secret");
  if (!isAuthorized(secret)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const key = process.env.GOOGLE_PLACES_API_KEY;
  const placeId = process.env.GOOGLE_PLACE_ID;
  if (!key || !placeId) {
    return Response.json(
      { ok: false, error: "Ustaw GOOGLE_PLACES_API_KEY i GOOGLE_PLACE_ID w .env.local" },
      { status: 400 }
    );
  }

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const url =
    "https://maps.googleapis.com/maps/api/place/details/json?fields=reviews&reviews_sort=newest&place_id=" +
    encodeURIComponent(placeId) +
    "&key=" +
    encodeURIComponent(key);

  const r = await fetch(url);
  const data = (await r.json()) as { result?: { reviews?: GReview[] }; error_message?: string };
  const reviews = data.result?.reviews ?? [];

  let imported = 0;
  for (const rv of reviews.slice(0, 5)) {
    const author = (rv.author_name ?? "Google").slice(0, 60);
    const body = (rv.text ?? "").trim().slice(0, 1000);
    const rating = Math.min(5, Math.max(1, Math.round(rv.rating ?? 5)));
    if (!body) continue;

    const { data: existing } = await db
      .from("reviews")
      .select("id")
      .eq("source", "google")
      .eq("author", author)
      .eq("body", body)
      .limit(1);

    if (!existing?.length) {
      await db.from("reviews").insert({ author, rating, body, source: "google", approved: true });
      imported += 1;
    }
  }

  return Response.json({ ok: true, fetched: reviews.length, imported });
}
