"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { uploadPhoto } from "@/components/admin/SiteEditor";
import { ALLERGEN_NAMES, effectiveAllergens, FROZEN } from "@/lib/allergens";
import { euroPrice } from "@/lib/currency";
import { dishPhoto, EMPTY_PLATE } from "@/lib/dishPhotos";
import { ING } from "@/lib/ingredients";
import type { MenuItem } from "@/lib/menuData";
import { Card, chip, Icon, inp, Label, main, plain, Seg, Sheet, soft, Toggle, Twice, useDesk, usePoll } from "./ui";

/** MENÙ: szukasz, dotykasz, zmieniasz. Wszystko od razu na stronie. */

export type Cat = { id: string; title: string; sort: number };
export type Item = { id: number; category_id: string; name: string; ing: string[] | null; price: string | null; note: string | null; slug: string | null; sort: number; allergens: number[] | null; hidden?: boolean | null; photo_url?: string | null; tag?: string | null; old_price?: string | null };

export const picOf = (it: Pick<Item, "name" | "photo_url" | "category_id">) => dishPhoto({ name: it.name, photo: it.photo_url ?? undefined } as MenuItem, it.category_id);
export const ingWords = (l: string[] | null) => (l ?? []).map((k) => ING[k]?.it ?? k).join(", ");
const slug = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
/** „pomodoro, salsiccia" → znane składniki (tłumaczą się same) albo tekst tak, jak wpisany. */
const REV = new Map(Object.entries(ING).map(([k, v]) => [plain(v.it), k]));
const toIng = (s: string) => s.split(/,|\n/).map((x) => x.trim()).filter(Boolean).map((x) => REV.get(plain(x)) ?? (ING[slug(x)] ? slug(x) : x.toLowerCase()));
const money = (s: string) => {
  const n = Number(s.replace(/[€\s]/g, "").replace(",", "."));
  return s.trim() && !s.includes("/") && Number.isFinite(n) ? n.toFixed(2).replace(".", ",") : s.trim();
};

type Filter = "all" | "new" | "offer" | "hidden" | "photo";
const FILTERS: [Filter, string][] = [["all", "Tutto"], ["new", "Novità"], ["offer", "Offerte"], ["hidden", "Nascosti"], ["photo", "Senza foto"]];
const BLANK: Item = { id: 0, category_id: "", name: "", ing: null, price: "", note: null, slug: null, sort: 0, allergens: null, hidden: false, photo_url: null, tag: null, old_price: null };

export default function Menu({ start }: { start?: number }) {
  const { api } = useDesk();
  const [cats, setCats] = useState<Cat[]>([]);
  const [items, setItems] = useState<Item[] | null>(null);
  const [q, setQ] = useState("");
  const [f, setF] = useState<Filter>("all");
  const [cat, setCat] = useState("");
  const [edit, setEdit] = useState<Item | null>(null);
  const first = useRef(start);

  const reload = usePoll(async () => {
    const j = await api<{ categories: Cat[]; items: Item[] }>("/api/admin/menu");
    if (!j.ok) return;
    setCats(j.categories);
    setItems(j.items);
    if (first.current) {
      const it = j.items.find((x) => x.id === first.current);
      first.current = undefined;
      if (it) setEdit(it);
    }
  }, 12_000, !edit);

  const n = plain(q.trim());
  const match = (it: Item) =>
    (f === "all" || (f === "new" || f === "offer" ? it.tag === f : f === "hidden" ? it.hidden : !picOf(it))) && (!n || plain(`${it.name} ${ingWords(it.ing)} ${it.note ?? ""}`).includes(n));
  const groups = cats.filter((c) => !cat || c.id === cat).map((c) => ({ c, l: (items ?? []).filter((it) => it.category_id === c.id && match(it)) })).filter((g) => g.l.length);

  return (
    <div>
      <div className="flex gap-2">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Piatto o ingrediente" aria-label="Cerca nel menù" className={inp} />
        <button type="button" aria-label="Nuovo piatto" onClick={() => setEdit({ ...BLANK, category_id: cat || cats[0]?.id || "" })} className="grid h-[3.3rem] w-[3.3rem] flex-none place-items-center rounded-[0.95rem] bg-red text-white"><Icon n="plus" /></button>
      </div>
      <div className="noscroll -mx-4 my-3 flex gap-2 overflow-x-auto px-4">
        <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria" className={`${chip(Boolean(cat))} max-w-[12rem] appearance-none truncate`}>
          <option value="">Categorie</option>
          {cats.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
        </select>
        {FILTERS.map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={chip(f === k)}>{l}</button>)}
      </div>
      {items === null && <Card className="h-96 animate-pulse">{null}</Card>}
      {items && !groups.length && <Card className="px-6 py-12 text-center"><p className="font-display text-[1.4rem]">Niente qui</p><p className="mt-1 opacity-60">{f === "new" || f === "offer" ? "Apri un piatto e scegli il segno." : "Prova un’altra parola."}</p></Card>}
      <div className="grid grid-cols-1 gap-4">
        {groups.map(({ c, l }) => (
          <section key={c.id} className="[content-visibility:auto] [contain-intrinsic-size:auto_600px]">
            <h2 className="font-display mb-1.5 px-1 text-[1.25rem]">{c.title}</h2>
            <Card>
              {l.map((it) => {
                const p = picOf(it);
                return (
                  <button key={it.id} type="button" onClick={() => setEdit(it)} className={`flex w-full items-center gap-3.5 border-t border-ink/10 px-3.5 py-2.5 text-left first:border-0 active:bg-ink/[0.04] ${it.hidden ? "opacity-45" : ""}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p?.small ?? EMPTY_PLATE} alt="" loading="lazy" width={52} height={52} className={`h-13 w-13 flex-none ${p?.own ? "rounded-[0.8rem] object-cover" : "object-contain"} ${p ? "" : "opacity-40"}`} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-[1.08rem] font-bold">{it.name}</span>
                        {it.tag && <span className="flex-none rounded-[0.45rem] bg-amber px-1.5 text-[0.78rem] font-bold">{it.tag === "new" ? "Novità" : "Offerta"}</span>}
                        {it.hidden && <Icon n="off" className="h-4 w-4" />}
                      </span>
                      <span className="block truncate text-[0.93rem] opacity-55">{ingWords(it.ing) || it.note}</span>
                    </span>
                    <span className="flex-none text-right font-bold tabular-nums">{it.price ? euroPrice(it.price) : "–"}</span>
                  </button>
                );
              })}
            </Card>
          </section>
        ))}
      </div>
      <DishSheet item={edit} cats={cats} close={() => setEdit(null)} saved={() => void reload()} last={(c) => Math.max(0, ...(items ?? []).filter((x) => x.category_id === c).map((x) => x.sort))} />
    </div>
  );
}

function DishSheet({ item, cats, close, saved, last }: { item: Item | null; cats: Cat[]; close: () => void; saved: () => void; last: (cat: string) => number }) {
  const { api, say, secret, open } = useDesk();
  const [v, setV] = useState<Item>(BLANK);
  const [ing, setIng] = useState("");
  const [busy, setBusy] = useState("");
  const [all, setAll] = useState(false);
  const [was, setWas] = useState("");
  const sign = (x: Item, i: string) => JSON.stringify([x.name, x.price, x.old_price, x.note, x.category_id, x.tag, Boolean(x.hidden), x.photo_url, x.allergens, i]);
  useEffect(() => {
    if (!item) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setV(item);
    setIng(ingWords(item.ing));
    setAll(false);
    setWas(sign(item, ingWords(item.ing)));
  }, [item]);
  const set = (p: Partial<Item>) => setV((x) => ({ ...x, ...p }));
  const dirty = item && sign(v, ing) !== was;
  const isNew = !v.id;
  const auto = useMemo(() => effectiveAllergens(undefined, { name: v.name, ing: toIng(ing), categoryId: v.category_id }), [v.name, v.category_id, ing]);
  const marks = v.allergens?.length ? v.allergens : auto;

  const store = async (x = v): Promise<Item | null> => {
    if (!x.name.trim()) return (say("Scrivi il nome", true), null);
    setBusy("save");
    const price = money(x.price ?? "");
    const j = await api<{ item: Item }>("/api/admin/menu", {
      action: "upsert_item",
      payload: { ...x, id: x.id || undefined, name: x.name.trim(), price, old_price: x.tag === "offer" ? money(x.old_price ?? "") : null, ing: toIng(ing), note: x.note?.trim() || null, sort: x.id ? x.sort : last(x.category_id) + 10, slug: x.slug ?? (/^(pizze|calzoni)/.test(x.category_id) ? slug(x.name) : null) },
    });
    setBusy("");
    if (!j.ok) return (say(`Non salvato: ${j.error ?? ""}`, true), null);
    setWas(sign(j.item, ing));
    setV(j.item);
    saved();
    return j.item;
  };
  const save = async () => {
    const it = await store();
    if (!it) return;
    if (isNew && !it.photo_url) {
      // nowe danie bez zdjęcia dostaje dobrane do składników
      setBusy("photo");
      const r = await api<{ item: Item }>("/api/admin/menu", { action: "auto_photo", payload: { id: it.id } });
      setBusy("");
      if (r.ok) {
        setV(r.item);
        setWas(sign(r.item, ing));
        saved();
        return say("È sul sito. La foto si può cambiare.");
      }
    }
    say("Salvato, è già sul sito");
    if (!isNew) close();
  };
  const photo = async (file?: File) => {
    if (!file) return;
    setBusy("photo");
    try {
      const url = await uploadPhoto(file, secret);
      set({ photo_url: url });
      if (v.id) {
        await api("/api/admin/menu", { action: "patch_item", payload: { id: v.id, photo_url: url } });
        setWas(sign({ ...v, photo_url: url }, ing));
        saved();
        say("Foto sul sito");
      }
    } catch {
      say("Foto non caricata, riprova", true);
    }
    setBusy("");
  };
  const make = async () => {
    if (!v.id) return;
    setBusy("photo");
    const r = await api<{ item: Item }>("/api/admin/menu", { action: "auto_photo", payload: { id: v.id } });
    setBusy("");
    if (!r.ok) return say("Non riuscito", true);
    set({ photo_url: r.item.photo_url });
    if (!dirty) setWas(sign({ ...v, photo_url: r.item.photo_url }, ing));
    saved();
  };
  const p = picOf(v);

  return (
    <Sheet
      open={Boolean(item)}
      close={close}
      title={isNew ? "Nuovo piatto" : v.name}
      foot={
        <AnimatePresence initial={false} mode="popLayout">
          {dirty || isNew ? (
            <motion.button key="save" type="button" disabled={Boolean(busy)} onClick={() => void save()} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className={main}>{busy ? "Un attimo…" : isNew ? "Metti sul sito" : "Salva"}</motion.button>
          ) : (
            <motion.div key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex min-h-[3.4rem] items-center justify-between gap-3">
              <span className="font-bold opacity-60">{v.hidden ? "Nascosto dal sito" : "Sul sito"}</span>
              <button type="button" onClick={() => { close(); open({ tab: "sito", page: "banner", dish: v.id }); }} className="flex min-h-11 items-center gap-2 rounded-[0.9rem] bg-amber px-4 font-bold"><Icon n="tag" className="h-5 w-5" /> Metti in evidenza</button>
            </motion.div>
          )}
        </AnimatePresence>
      }
    >
      <div className="grid grid-cols-1 gap-5 pb-2">
        <div className="flex items-center gap-4">
          <label className="group relative block h-32 w-32 flex-none cursor-pointer">
            <AnimatePresence mode="popLayout" initial={false}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <motion.img key={p?.small ?? "none"} src={p?.src ?? EMPTY_PLATE} alt="" initial={{ opacity: 0, scale: 0.6, rotate: -60 }} animate={{ opacity: busy === "photo" ? 0.35 : p ? 1 : 0.45, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 0.6 }} transition={soft} className={`h-full w-full ${p?.own ? "rounded-[1.3rem] object-cover" : "object-contain"}`} />
            </AnimatePresence>
            <span className="absolute bottom-0 right-0 grid h-11 w-11 place-items-center rounded-full bg-red text-white ring-4 ring-dough"><Icon n="photo" className="h-5 w-5" /></span>
            <input type="file" accept="image/*" className="sr-only" aria-label="Cambia foto" onChange={(e) => { void photo(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <div className="grid grid-cols-1 min-w-0 flex-1 gap-2">
            <label className="flex min-h-12 items-center justify-between gap-3 font-bold">Sul sito <Toggle on={!v.hidden} label="Sul sito" set={(on) => set({ hidden: !on })} /></label>
            {!isNew && <button type="button" disabled={busy === "photo"} onClick={() => void make()} className="min-h-11 rounded-[0.9rem] bg-white px-3 text-[0.95rem] font-bold">Foto automatica</button>}
          </div>
        </div>
        <Label t="Nome"><input className={inp} value={v.name} onChange={(e) => set({ name: e.target.value })} autoFocus={item?.id === 0} /></Label>
        <Seg id="tag" value={v.tag === "new" || v.tag === "offer" ? v.tag : "none"} set={(t) => set({ tag: t === "none" ? null : t, old_price: t === "offer" ? (v.old_price ?? v.price) : null })} items={[["none", "Normale"], ["new", "Novità"], ["offer", "Offerta"]]} />
        <div className="flex gap-3">
          <div className="min-w-0 flex-1"><Label t="Prezzo €"><input className={`${inp} font-bold tabular-nums`} inputMode="decimal" value={v.price ?? ""} onChange={(e) => set({ price: e.target.value })} /></Label></div>
          <AnimatePresence initial={false}>
            {v.tag === "offer" && (
              <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="min-w-0 flex-1">
                <Label t="Prima €"><input className={`${inp} tabular-nums line-through`} inputMode="decimal" value={v.old_price ?? ""} onChange={(e) => set({ old_price: e.target.value })} /></Label>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <Label t="Ingredienti, con la virgola"><textarea rows={3} className={`${inp} resize-none`} value={ing} onChange={(e) => setIng(e.target.value)} /></Label>
        <Label t="Categoria">
          <select className={inp} value={v.category_id} onChange={(e) => set({ category_id: e.target.value })}>{cats.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}</select>
        </Label>
        <Label t="Nota"><input className={inp} value={v.note ?? ""} onChange={(e) => set({ note: e.target.value })} placeholder="per due persone, gr. 500…" /></Label>
        <div>
          <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left font-bold">
            <span><span className="opacity-60">Allergeni</span> <span className="ml-1 tabular-nums">{marks.length ? marks.map((n) => (n === FROZEN ? "*" : n)).join(" ") : "nessuno"}</span></span>
            <Icon n="go" className={`h-5 w-5 opacity-40 transition-transform ${all ? "rotate-90" : ""}`} />
          </button>
          <AnimatePresence initial={false}>
            {all && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={soft} className="overflow-hidden">
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[...Object.keys(ALLERGEN_NAMES).map(Number).filter((n) => n !== FROZEN), FROZEN].map((n) => {
                    const on = marks.includes(n);
                    return <button key={n} type="button" aria-pressed={on} onClick={() => set({ allergens: on ? marks.filter((x) => x !== n) : [...marks, n].sort((a, b) => a - b) })} className={`min-h-10 rounded-[0.75rem] px-3 text-[0.93rem] font-bold ${on ? "bg-red text-white" : "bg-white"}`}>{n === FROZEN ? "Surgelato" : ALLERGEN_NAMES[n]?.it}</button>;
                  })}
                </div>
                {Boolean(v.allergens?.length) && <button type="button" onClick={() => set({ allergens: null })} className="mt-2 min-h-11 text-[0.95rem] underline underline-offset-4 opacity-70">Calcola dagli ingredienti</button>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {!isNew && <Twice label="Cancella il piatto" sure="Tocca ancora, sparisce per sempre" run={() => void api("/api/admin/menu", { action: "delete_item", payload: { id: v.id } }).then((j) => { if (!j.ok) return say("Non cancellato", true); saved(); close(); say("Cancellato"); })} />}
      </div>
    </Sheet>
  );
}
