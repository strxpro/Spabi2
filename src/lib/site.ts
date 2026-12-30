import { cleanContent, type SiteContent } from "@/content/model";
import { MENU as STATIC_MENU, type MenuCategory, type MenuItem } from "./menuData";

/** Surowe wiersze z bazy → kształt, którego używa strona. Wspólne dla serwera i przeglądarki. */

export type DbCat = { id: string; title: string; kicker: string | null; footnote: string | null; sort: number };
export type DbItem = {
  id: number; category_id: string; name: string; ing: string[] | null; price: string | null; note: string | null;
  slug: string | null; sort: number; allergens: number[] | null; hidden?: boolean | null; photo_url?: string | null; tag?: string | null; old_price?: string | null;
};
export type DbSetting = { key: string; value: unknown };

export type SiteState = {
  menu: MenuCategory[];
  live: boolean;
  orderingEnabled: boolean;
  galleryEnabled: boolean;
  galleryPhotos: string[];
  /** true = strona zamknięta hasłem */
  gate: boolean;
  content: SiteContent;
};

export const FALLBACK: SiteState = {
  menu: STATIC_MENU,
  live: false,
  orderingEnabled: false,
  galleryEnabled: false,
  galleryPhotos: [],
  gate: false,
  content: {},
};

export function toMenu(cats: DbCat[], items: DbItem[]): MenuCategory[] {
  const by = new Map<string, MenuItem[]>();
  for (const it of items) {
    if (it.hidden) continue; // schowane z panelu albo głosem („togli per oggi")
    const list = by.get(it.category_id) ?? [];
    list.push({
      name: it.name,
      ing: it.ing ?? undefined,
      price: it.price ?? undefined,
      note: it.note ?? undefined,
      slug: it.slug ?? undefined,
      allergens: it.allergens ?? undefined,
      photo: it.photo_url ?? undefined,
      id: it.id,
      tag: it.tag === "new" || it.tag === "offer" ? it.tag : undefined,
      oldPrice: it.tag === "offer" ? (it.old_price ?? undefined) : undefined,
    });
    by.set(it.category_id, list);
  }
  return cats
    .map((c) => ({ id: c.id, title: c.title, kicker: c.kicker ?? undefined, footnote: c.footnote ?? undefined, items: by.get(c.id) ?? [] }))
    .filter((c) => c.items.length > 0);
}

export function toState(settings: DbSetting[] | null, cats: DbCat[] | null, items: DbItem[] | null, prev: SiteState = FALLBACK): SiteState {
  const next: SiteState = { ...prev };
  if (settings) {
    const f = new Map(settings.map((r) => [r.key, r.value]));
    next.orderingEnabled = f.get("ordering_enabled") === true;
    next.galleryEnabled = f.get("gallery_enabled") === true;
    next.gate = f.get("construction_gate") === true;
    const ph = f.get("gallery_photos");
    next.galleryPhotos = Array.isArray(ph) ? ph.filter((p): p is string => typeof p === "string" && p.trim() !== "") : [];
    next.content = cleanContent(f.get("site_content"));
  }
  if (cats?.length && items) {
    const m = toMenu(cats, items);
    if (m.length) {
      next.menu = m;
      next.live = true;
    }
  }
  return next;
}
