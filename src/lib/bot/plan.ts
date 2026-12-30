import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ALL_TEXTS, textOf } from "@/content/model";
import { readContent } from "@/lib/contentStore";
import { dishPhoto } from "@/lib/dishPhotos";
import { ING } from "@/lib/ingredients";
import { isTopic, TOPICS } from "@/lib/mail";
import type { MenuItem } from "@/lib/menuData";
import { cleanReport, readReport, summary } from "@/lib/report";
import { DAYS_IT, normIng, normPrice, normRanges, SECTION_IT, SETTING_IT, type Item, type PlannedCall } from "./tools";

/**
 * PLAN DO POTWIERDZENIA jako karteczki, które da się poprawić ręcznie:
 * każde danie i każdy tekst osobno, z tym, co było, i tym, co będzie.
 */
export type PlanField = { k: string; label: string; type: "text" | "area" | "price" | "cat" | "tag" | "hours" | "topic" | "date"; value: string; old?: string };
export type PlanItem = { i: number; j: number; kind: "new" | "edit" | "del" | "text" | "site"; title: string; sub?: string; photo?: string | null; fields: PlanField[]; warn?: string };
export type PlanEdit = { i: number; j: number; remove?: boolean; set?: Record<string, string> };

const str = (v: unknown) => (typeof v === "string" ? v.trim() : v == null ? "" : String(v).trim());
const args = (c: PlannedCall): Record<string, unknown> => {
  try {
    const a = JSON.parse(c.args || "{}") as unknown;
    return a && typeof a === "object" && !Array.isArray(a) ? (a as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};
const list = (v: unknown) => (Array.isArray(v) ? (v as Record<string, unknown>[]) : []);
export const ingText = (v: unknown) => (normIng(v) ?? []).map((k) => ING[k]?.it ?? k).join(", ");
const hours = (v: unknown) => (normRanges(v) ?? []).map((r) => r.join("-")).join(", ") || "chiuso";

export async function planItems(db: SupabaseClient, calls: PlannedCall[]): Promise<PlanItem[]> {
  const out: PlanItem[] = [];
  const parsed = calls.map(args);
  const ids = parsed.flatMap((a, i) => (calls[i].name === "update_menu_items" ? list(a.updates).map((u) => Number(u.id)) : calls[i].name === "delete_menu_item" ? [Number(a.id)] : [])).filter(Number.isFinite);
  const [{ data: rows }, { data: cats }, content] = await Promise.all([
    ids.length ? db.from("menu_items").select("*").in("id", ids) : Promise.resolve({ data: [] }),
    db.from("menu_categories").select("id,title"),
    readContent(db),
  ]);
  const byId = new Map(((rows ?? []) as Item[]).map((r) => [r.id, r]));
  const catIds = new Set(((cats ?? []) as { id: string }[]).map((c) => c.id));
  const pic = (it: { name: string; photo_url?: string | null }, cat: string) => dishPhoto({ name: it.name, photo: it.photo_url ?? undefined } as MenuItem, cat)?.small ?? null;

  for (const [i, c] of calls.entries()) {
    const a = parsed[i];
    const one = (p: Omit<PlanItem, "i" | "j">, j = 0) => out.push({ i, j, ...p });
    switch (c.name) {
      case "update_menu_items":
        list(a.updates).forEach((u, j) => {
          const it = byId.get(Number(u.id));
          if (!it) return one({ kind: "edit", title: `#${u.id}`, fields: [], warn: "Piatto non trovato" }, j);
          const f = (k: string, label: string, type: PlanField["type"], old: string, now: unknown): PlanField => ({ k, label, type, value: now === undefined ? old : str(now), old });
          one(
            {
              kind: "edit",
              title: it.name,
              sub: u.hidden === true ? "Sparisce dal sito" : u.hidden === false ? "Torna sul sito" : undefined,
              photo: str(u.photo_url) || pic(it, it.category_id),
              fields: [
                f("name", "Nome", "text", it.name, u.name),
                f("price", "Prezzo", "price", it.price ?? "", u.price === undefined ? undefined : (normPrice(u.price) ?? str(u.price))),
                f("ingredients", "Ingredienti", "area", ingText(it.ing ?? []), u.ingredients === undefined ? undefined : ingText(u.ingredients)),
                f("note", "Nota", "text", it.note ?? "", u.note),
                f("tag", "Segno", "tag", it.tag ?? "none", u.tag),
                f("category_id", "Categoria", "cat", it.category_id, u.category_id),
              ],
              warn: u.price !== undefined && !normPrice(u.price) ? "Prezzo da controllare" : undefined,
            },
            j
          );
        });
        break;
      case "add_menu_items":
        list(a.items).forEach((it, j) => {
          const price = normPrice(it.price);
          const cat = str(it.category_id);
          const name = str(it.name);
          one(
            {
              kind: "new",
              title: name || "Senza nome",
              photo: str(it.photo_url) || null,
              fields: [
                { k: "name", label: "Nome", type: "text", value: name },
                { k: "price", label: "Prezzo", type: "price", value: price ?? str(it.price) },
                { k: "category_id", label: "Categoria", type: "cat", value: cat },
                { k: "ingredients", label: "Ingredienti", type: "area", value: ingText(it.ingredients ?? []) },
                { k: "note", label: "Nota", type: "text", value: str(it.note) },
                { k: "tag", label: "Segno", type: "tag", value: str(it.tag) || "none" },
              ],
              warn: [!name && "nome", !price && "prezzo", !catIds.has(cat) && "categoria"].filter(Boolean).length ? `Manca: ${[!name && "nome", !price && "prezzo", !catIds.has(cat) && "categoria"].filter(Boolean).join(", ")}` : undefined,
            },
            j
          );
        });
        break;
      case "delete_menu_item": {
        const it = byId.get(Number(a.id));
        one({ kind: "del", title: it?.name ?? `#${a.id}`, sub: "Cancellato per sempre", photo: it ? pic(it, it.category_id) : null, fields: [] });
        break;
      }
      case "add_category":
        one({ kind: "new", title: "Nuova categoria", fields: [{ k: "title", label: "Nome", type: "text", value: str(a.title) }] });
        break;
      case "update_site_texts":
        list(a.updates).forEach((u, j) => {
          const k = str(u.key);
          one({ kind: "text", title: ALL_TEXTS[k]?.label ?? k, fields: [{ k: "text", label: "Testo", type: "area", value: str(u.text), old: k in ALL_TEXTS ? textOf(content, k, "it") : undefined }], warn: k in ALL_TEXTS ? undefined : "Testo non trovato" }, j);
        });
        break;
      case "update_site_info":
        one({ kind: "site", title: str(a.field), fields: [{ k: "value", label: "Nuovo valore", type: "text", value: str(a.value), old: (content.info as Record<string, string> | undefined)?.[str(a.field)] }] });
        break;
      case "set_opening_hours":
        one({ kind: "site", title: "Orari", sub: (Array.isArray(a.days) ? a.days : []).map((d) => DAYS_IT[Number(d)] ?? "?").join(", "), fields: [{ k: "ranges", label: "Orario", type: "hours", value: hours(a.ranges) }], warn: normRanges(a.ranges) ? undefined : "Orario da controllare" });
        break;
      case "set_banner":
        one(a.on === false ? { kind: "site", title: "Cartello", sub: "Sparisce dal sito", fields: [] } : { kind: "site", title: "Cartello sul sito", fields: [{ k: "text", label: "Testo", type: "area", value: str(a.text) }, { k: "until", label: "Fino al", type: "date", value: str(a.until) }] });
        break;
      case "send_newsletter":
        one({ kind: "site", title: "E-mail agli iscritti", fields: [{ k: "title", label: "Titolo", type: "text", value: str(a.title) }, { k: "text", label: "Testo", type: "area", value: str(a.text) }, { k: "topic", label: "A chi", type: "topic", value: isTopic(a.topic) ? a.topic : "new" }] });
        break;
      case "reply_guest":
      case "reply_customer":
        one({ kind: "site", title: "Risposta al cliente", sub: str(a.email) || undefined, fields: [{ k: "text", label: "Testo", type: "area", value: str(a.text) }] });
        break;
      case "set_setting":
        one({ kind: "site", title: (SETTING_IT[str(a.key)]?.[a.value ? 0 : 1] ?? `${str(a.key)}: ${a.value ? "acceso" : "spento"}`).replace(/^[^\p{L}]+/u, ""), fields: [] });
        break;
      case "set_site_section":
        one({ kind: "site", title: SECTION_IT[str(a.section)] ?? str(a.section), sub: a.visible ? "Torna sul sito" : "Sparisce dal sito", fields: [] });
        break;
      case "set_report":
        one({ kind: "site", title: "Riepilogo automatico", sub: summary(cleanReport({ ...(await readReport(db)), ...a })), fields: [] });
        break;
      default:
        one({ kind: "site", title: { gallery: "Galleria foto", set_site_color: "Colore del sito", set_site_photo: "Foto del sito", undo_site_change: "Annulla l'ultima modifica", update_review: "Recensione", set_order_status: `Ordine ${str(a.code)}` }[c.name] ?? c.name, sub: str(a.hex) || str(a.status) || str(a.slot) || undefined, fields: [] });
    }
  }
  return out;
}

/** Wyrzuca „zmiany", które niczego nie zmieniają (np. usunięcie notatki, której nie ma). */
export async function trimPlan(db: SupabaseClient, calls: PlannedCall[]): Promise<PlannedCall[]> {
  const items = await planItems(db, calls);
  const idle = items.filter((x) => x.kind === "edit" && !x.warn && !x.sub && x.fields.length > 0 && x.fields.every((f) => f.value === f.old || (f.k === "tag" && f.value === "none" && !f.old)));
  if (!idle.length) return calls;
  return applyEdits(
    calls,
    idle.filter((x) => {
      const u = list(args(calls[x.i]).updates)[x.j] ?? {};
      return u.photo_url === undefined && u.old_price === undefined;
    }).map((x) => ({ i: x.i, j: x.j, remove: true }))
  );
}

/** Nanosi ręczne poprawki na zapisany plan. Usunięte pozycje znikają, reszta zostaje jak była. */
export function applyEdits(calls: PlannedCall[], edits: PlanEdit[]): PlannedCall[] {
  const at = (i: number, j: number) => edits.find((e) => e.i === i && e.j === j);
  const out: PlannedCall[] = [];
  calls.forEach((c, i) => {
    const a = args(c);
    const key = c.name === "add_menu_items" ? "items" : c.name === "update_menu_items" || c.name === "update_site_texts" ? "updates" : "";
    const patch = (row: Record<string, unknown>, set: Record<string, string> = {}) => {
      const r = { ...row };
      for (const [k, v] of Object.entries(set)) {
        if (k === "ranges") r.ranges = /chius/i.test(v) || !v.trim() ? [] : v.split(/,|;| e /).map((x) => x.split(/[-–]/).map((t) => t.trim())).filter((x) => x.length === 2);
        else if (k === "ingredients") r.ingredients = v.split(/,|\n/).map((x) => x.trim()).filter(Boolean);
        else r[k] = v;
      }
      return r;
    };
    if (key) {
      const rows = list(a[key]).flatMap((row, j) => (at(i, j)?.remove ? [] : [patch(row, at(i, j)?.set)]));
      if (rows.length) out.push({ name: c.name, args: JSON.stringify({ ...a, [key]: rows }) });
      return;
    }
    const e = at(i, 0);
    if (!e?.remove) out.push({ name: c.name, args: JSON.stringify(patch(a, e?.set)) });
  });
  return out;
}
