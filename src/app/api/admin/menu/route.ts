import { adminClient, isAuthorized } from "@/lib/adminServer";
import { autoPhoto } from "@/lib/autoPhoto";

/**
 * Edycja menu z panelu admina (service_role, chronione hasłem panelu).
 * GET  → pełne menu (kategorie + pozycje)
 * POST → { action, payload }:
 *   upsert_item    { id?, category_id, name, ing, price, note, slug, sort, allergens }
 *   patch_item     { id, ...pola do zmiany } — np. szybka zmiana ceny z listy
 *   delete_item    { id }
 *   upsert_category{ id, title, kicker, footnote, sort }
 *   delete_category{ id }
 *   import_items   { items: [{ category_id, name, ing?, price?, note?, allergens? }] }
 *     — import z PDF/Word: bez duplikatów (dopasowanie po znormalizowanej
 *       nazwie w kategorii → istniejąca pozycja jest AKTUALIZOWANA, nowa
 *       jest DODAWANA na koniec kategorii).
 */

export const dynamic = "force-dynamic";

function auth(request: Request) {
  const secret =
    new URL(request.url).searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  return isAuthorized(secret);
}

export async function GET(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const [cats, items] = await Promise.all([
    db.from("menu_categories").select("*").order("sort"),
    db.from("menu_items").select("*").order("sort"),
  ]);
  if (cats.error) return Response.json({ ok: false, error: cats.error.message }, { status: 500 });
  if (items.error) return Response.json({ ok: false, error: items.error.message }, { status: 500 });
  return Response.json({ ok: true, categories: cats.data, items: items.data });
}

export async function POST(request: Request) {
  if (!auth(request)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { action, payload } = await request.json();

  if (action === "upsert_item") {
    const row = {
      category_id: payload.category_id,
      name: payload.name,
      ing: payload.ing?.length ? payload.ing : null,
      price: payload.price || null,
      note: payload.note || null,
      slug: payload.slug || null,
      sort: payload.sort ?? 0,
      allergens: payload.allergens?.length ? payload.allergens : null,
      // stare wersje panelu nie znają tych pól: bez nich zostaje to, co jest w bazie
      ...("photo_url" in payload ? { photo_url: payload.photo_url || null } : {}),
      ...("hidden" in payload ? { hidden: Boolean(payload.hidden) } : {}),
      ...("tag" in payload ? { tag: payload.tag === "new" || payload.tag === "offer" ? payload.tag : null, old_price: payload.tag === "offer" ? payload.old_price || null : null } : {}),
      updated_at: new Date().toISOString(),
    };
    const q = payload.id
      ? db.from("menu_items").update(row).eq("id", payload.id).select().single()
      : db.from("menu_items").insert(row).select().single();
    const { data, error } = await q;
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true, item: data });
  }

  // zdjęcie dobrane przez stronę: najbliższe danie z karty, a pizza z ułożonymi dodatkami
  if (action === "auto_photo") {
    const { data: r } = await db.from("menu_items").select("id,name,ing,category_id").eq("id", payload.id).limit(1);
    if (!r?.[0]) return Response.json({ ok: false, error: "not-found" }, { status: 404 });
    const url = await autoPhoto(db, new URL(request.url).origin, r[0].category_id, { name: r[0].name, ing: r[0].ing ?? undefined });
    const { data, error } = await db.from("menu_items").update({ photo_url: url, updated_at: new Date().toISOString() }).eq("id", payload.id).select().single();
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true, item: data });
  }

  // szybka zmiana pojedynczych pól (np. cena wprost z listy pozycji)
  if (action === "patch_item") {
    const allowed = ["price", "note", "name", "sort", "allergens", "ing", "category_id", "hidden", "photo_url", "tag", "old_price"] as const;
    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
    for (const k of allowed) if (k in payload) patch[k] = payload[k];
    const { data, error } = await db
      .from("menu_items")
      .update(patch)
      .eq("id", payload.id)
      .select()
      .single();
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true, item: data });
  }

  // import z PDF/Word — upsert bez duplikatów po (kategoria, znormalizowana nazwa)
  if (action === "import_items") {
    const norm = (s: string) =>
      s
        .toLowerCase()
        .normalize("NFD")
        .replace(/[̀-ͯ]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();

    const { data: existing, error: exErr } = await db
      .from("menu_items")
      .select("id, category_id, name, sort");
    if (exErr) return Response.json({ ok: false, error: exErr.message }, { status: 500 });

    const byKey = new Map<string, { id: number; sort: number }>();
    const maxSort = new Map<string, number>();
    for (const it of existing ?? []) {
      byKey.set(`${it.category_id}::${norm(it.name)}`, { id: it.id, sort: it.sort });
      maxSort.set(it.category_id, Math.max(maxSort.get(it.category_id) ?? 0, it.sort));
    }

    let inserted = 0;
    let updated = 0;
    const errors: string[] = [];
    const seen = new Set<string>(); // dedupe także WEWNĄTRZ importowanego pliku

    for (const raw of (payload.items ?? []) as Array<Record<string, unknown>>) {
      const category_id = String(raw.category_id ?? "");
      const name = String(raw.name ?? "").trim();
      if (!category_id || !name) continue;
      const key = `${category_id}::${norm(name)}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const fields = {
        name,
        ing: Array.isArray(raw.ing) && raw.ing.length ? raw.ing : null,
        price: raw.price ? String(raw.price) : null,
        note: raw.note ? String(raw.note) : null,
        allergens: Array.isArray(raw.allergens) && raw.allergens.length ? raw.allergens : null,
        updated_at: new Date().toISOString(),
      };

      const ex = byKey.get(key);
      if (ex) {
        const { error } = await db.from("menu_items").update(fields).eq("id", ex.id);
        if (error) errors.push(`${name}: ${error.message}`);
        else updated++;
      } else {
        const nextSort = (maxSort.get(category_id) ?? 0) + 10;
        maxSort.set(category_id, nextSort);
        const { error } = await db
          .from("menu_items")
          .insert({ category_id, sort: nextSort, ...fields });
        if (error) errors.push(`${name}: ${error.message}`);
        else inserted++;
      }
    }
    return Response.json({ ok: true, inserted, updated, errors });
  }

  if (action === "delete_item") {
    const { error } = await db.from("menu_items").delete().eq("id", payload.id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (action === "upsert_category") {
    const row = {
      id: payload.id,
      title: payload.title,
      kicker: payload.kicker || null,
      footnote: payload.footnote || null,
      sort: payload.sort ?? 0,
    };
    const { error } = await db.from("menu_categories").upsert(row);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  if (action === "delete_category") {
    const { error } = await db.from("menu_categories").delete().eq("id", payload.id);
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  return Response.json({ ok: false, error: "unknown-action" }, { status: 400 });
}
