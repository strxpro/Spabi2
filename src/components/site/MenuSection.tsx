"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LOCALES } from "@/i18n/config";
import { ALLERGEN_NAMES, allergenLabel, effectiveAllergens } from "@/lib/allergens";
import { euroPrice, hasAmount, localPrice } from "@/lib/currency";
import { activeCount, firstPrice, NO_FILTERS, passes, type Filters } from "@/lib/dietary";
import { dishPhoto, EMPTY_PLATE, GROUP_PHOTO } from "@/lib/dishPhotos";
import { hit } from "@/lib/hit";
import { ING, ingredientsText } from "@/lib/ingredients";
import { catFootnote, catTitle } from "@/lib/menuCategories";
import type { MenuCategory, MenuItem } from "@/lib/menuData";
import { itemName, itemNameAll } from "@/lib/menuItems";
import { noteText } from "@/lib/menuNotes";
import { useSite } from "@/lib/MenuProvider";
import { pin, smoothScrollTo } from "@/lib/smoothScroll";
import { useReservation } from "@/lib/ReservationProvider";
import Banner from "./Banner";
import { Next, Pull } from "./bits";
import GoodToKnow from "./GoodToKnow";
import Sheet from "./Sheet";
import { useStage } from "./Stage";

/**
 * CAŁE MENU: pięć talerzy = pięć grup, pod nimi pasek z rozwijaną listą kategorii, filtrami i szukajką.
 * Na telefonie lista kategorii i filtry wjeżdżają jako okno od dołu (Sheet.tsx).
 * Nic się nie przesuwa w bok. Szukajka działa po nazwie i składnikach, we wszystkich sześciu językach naraz.
 */

const GROUPS = ["start", "pizza", "kitchen", "sweet", "drink"] as const;
type Group = (typeof GROUPS)[number];

/** Nowe kategorie z panelu trafiają do właściwej grupy po nazwie. */
export const groupOf = (id: string): Group => {
  if (/^(antipast|sfizio|fritt)/.test(id)) return "start";
  if (/^(pizz|calzon|aggiunt|sostituz)/.test(id)) return "pizza";
  if (/^(dessert|dolc|gelat)/.test(id)) return "sweet";
  if (/^(aperitiv|bevand|bibit|birr|vin|bollicin|caff|amar|digest|cocktail)/.test(id)) return "drink";
  return "kitchen";
};

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l");
const AVOID = [1, 7, 3, 4, 2, 14, 8, 5, 6, 9, 10, 11, 12, 13];
const MAX = 20;

export default function MenuSection() {
  const { tx, menu, locale, show } = useSite();
  const stage = useStage();
  const [group, setGroup] = useState<Group>("pizza");
  const [dir, setDir] = useState(1);
  /** Otwartych może być kilka: nic się nie zamyka samo, więc lista nie ucieka spod palca. */
  const [open, setOpen] = useState<string[]>(["pizze-speciali"]);
  /** Kategoria, na którą właśnie patrzysz. Jej nazwa stoi na rozwijanej liście. */
  const [at, setAt] = useState("");
  /** Jedno otwarte danie w całym menu: następne zamyka poprzednie. */
  const [dish, setDish] = useState("");
  const [panel, setPanel] = useState<null | "list" | "filter" | "find">(null);
  const [f, setF] = useState<Filters>(NO_FILTERS);
  /** Na telefonie filtry zbierają się tu, a menu zmienia się raz, po „Pokaż". */
  const [draft, setDraft] = useState<Filters>(NO_FILTERS);
  const [phone, setPhone] = useState(false);
  const [q, setQ] = useState("");
  const [stuck, setStuck] = useState(false);
  const sill = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  // pasek dostaje własne tło dopiero, gdy się przyklei
  useEffect(() => {
    // liczone z pozycji, nie obserwatorem: Safari na iPhonie potrafił przegapić moment przyklejenia
    // i przycisk w rogu zostawał na filtrach
    let raf = 0;
    const look = () => {
      raf = 0;
      const el = sill.current;
      const end = bar.current?.parentElement?.getBoundingClientRect().bottom ?? 0;
      if (el) setStuck(el.getBoundingClientRect().top < 76 && end > 40);
    };
    const on = () => { raf ||= requestAnimationFrame(look); };
    on();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  // na telefonie flaga w rogu ustępuje miejsca nazwie kategorii
  useEffect(() => {
    document.documentElement.toggleAttribute("data-bar", stuck);
    if (!stuck) return;
    let raf = 0;
    const look = () => {
      raf = 0;
      let id = "";
      for (const el of document.querySelectorAll<HTMLElement>("#menu [data-cat]")) if (el.getBoundingClientRect().top < 170) id = el.dataset.cat!;
      setAt(id);
    };
    const f = () => { raf ||= requestAnimationFrame(look); };
    f();
    window.addEventListener("scroll", f, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", f);
      document.documentElement.removeAttribute("data-bar");
    };
  }, [stuck]);

  // słowa w opisie („birre artigianali") otwierają od razu właściwą kategorię
  useEffect(() => {
    const h = (e: Event) => {
      const cat = String((e as CustomEvent).detail?.cat ?? "");
      setQ("");
      setPanel(null);
      setF(NO_FILTERS);
      if ((GROUPS as readonly string[]).includes(cat)) {
        const g = cat as Group;
        setGroup(g);
        setOpen(menu.filter((c) => groupOf(c.id) === g).slice(0, 1).map((c) => c.id));
      } else if (menu.some((c) => c.id === cat)) {
        setGroup(groupOf(cat));
        setOpen([cat]);
      }
    };
    window.addEventListener("spabi-menu", h);
    return () => window.removeEventListener("spabi-menu", h);
  }, [menu]);

  // danie z rozmowy albo z baneru: kategoria się rozwija, strona dojeżdża do talerza
  useEffect(() => {
    const h = (e: Event) => {
      const id = String((e as CustomEvent).detail ?? "");
      const c = menu.find((x) => x.items.some((it) => `${x.id}/${it.name}` === id));
      if (!c) return stage.go("#menu");
      setQ("");
      setPanel(null);
      setF(NO_FILTERS);
      setGroup(groupOf(c.id));
      setOpen((o) => [...new Set([...o, c.id])]);
      setDish("");
      setTimeout(() => {
        const el = document.querySelector<HTMLElement>(`[data-dish="${CSS.escape(id)}"]`);
        if (!el) return;
        smoothScrollTo(el);
        setTimeout(() => setDish(id), 950);
      }, 520);
    };
    window.addEventListener("spabi-dish", h);
    return () => window.removeEventListener("spabi-dish", h);
  }, [menu, stage]);

  // rozwinięty panel zamyka dotknięcie obok i Escape
  useEffect(() => {
    if (phone || (panel !== "list" && panel !== "filter")) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    const out = (e: PointerEvent) => !bar.current?.contains(e.target as Node) && setPanel(null);
    window.addEventListener("keydown", key);
    const id = setTimeout(() => window.addEventListener("pointerdown", out), 50);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", out);
    };
  }, [panel, phone]);

  // krótsza lista (filtr, szukanie) = wracamy na jej początek, inaczej ekran zostałby gdzieś pod menu
  useEffect(() => {
    const y = sill.current?.getBoundingClientRect().top ?? 0;
    const b = bar.current?.getBoundingClientRect();
    if (b && y < -4 && b.bottom > 0 && b.top < 200) window.scrollTo({ top: window.scrollY + y + 2, behavior: "instant" });
  }, [q, f]);

  const index = useMemo(
    () =>
      menu.flatMap((c) =>
        c.items.map((it) => {
          const name = plain(itemNameAll(it.name, c.id).join(" "));
          const ing = plain((it.ing ?? []).flatMap((k) => (ING[k] ? LOCALES.map((l) => ING[k][l]) : [k])).join(" "));
          return { c, it, name, ing };
        })
      ),
    [menu]
  );
  const words = plain(q).split(/\s+/).filter(Boolean);
  const hits = words.length
    ? index
        .filter((x) => words.every((w) => x.name.includes(w) || x.ing.includes(w)))
        .sort((a, b) => Number(words.every((w) => b.name.includes(w))) - Number(words.every((w) => a.name.includes(w))))
        .slice(0, 40)
    : [];

  const on = activeCount(f);
  /** Menu po filtrach. Dodatki i zamiany to nie dania, więc przy filtrach znikają. */
  const seen = useMemo(() => {
    if (!on) return menu;
    return menu
      .filter((c) => !/^(aggiunt|sostituz)/.test(c.id))
      .map((c) => {
        const items = c.items.filter((it) => passes(c, it, f));
        return { ...c, items: f.cheap ? [...items].sort((a, b) => (firstPrice(a.price) ?? 999) - (firstPrice(b.price) ?? 999)) : items };
      })
      .filter((c) => c.items.length);
  }, [menu, f, on]);
  const count = useMemo(() => {
    const n = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
    for (const c of seen) n[groupOf(c.id)] += c.items.length;
    return n;
  }, [seen]);
  const total = GROUPS.reduce((s, g) => s + count[g], 0);
  /** Alergeny, które naprawdę występują w tym menu. */
  const avoidable = useMemo(() => {
    const s = new Set<number>();
    for (const c of menu) for (const it of c.items) for (const a of effectiveAllergens(it.allergens, { name: it.name, ing: it.ing, categoryId: c.id })) s.add(a);
    return AVOID.filter((n) => s.has(n));
  }, [menu]);

  const tags = useMemo(() => {
    const n = { new: 0, offer: 0 };
    for (const c of menu) for (const it of c.items) if (it.tag) n[it.tag]++;
    return n;
  }, [menu]);

  if (!show("menu")) return null;
  const cats = seen.filter((c) => groupOf(c.id) === group);
  const current = cats.find((c) => c.id === (stuck ? at : "")) ?? cats.find((c) => open.includes(c.id)) ?? cats[0];

  const pick = (g: Group) => {
    setDir(GROUPS.indexOf(g) < GROUPS.indexOf(group) ? -1 : 1);
    setGroup(g);
    setQ("");
    if (panel === "find") setPanel(null);
    setOpen(menu.filter((c) => groupOf(c.id) === g).slice(0, 1).map((c) => c.id));
  };
  /** „Nowości" i „Okazje" jednym dotknięciem: od razu grupa, w której coś takiego jest. */
  const tagged = (t: "new" | "offer") => {
    const on = f.only !== t;
    setF({ ...NO_FILTERS, only: on ? t : "" });
    if (!on) return;
    const has = (g: Group) => menu.some((c) => groupOf(c.id) === g && c.items.some((it) => it.tag === t));
    if (!has(group)) setGroup(GROUPS.find(has) ?? group);
  };
  const goCat = (c: MenuCategory) => {
    const g = groupOf(c.id);
    if (g !== group) setDir(GROUPS.indexOf(g) < GROUPS.indexOf(group) ? -1 : 1);
    setGroup(g);
    setOpen((o) => (g === group ? [...new Set([...o, c.id])] : [c.id]));
    setQ("");
    setPanel(null);
    setTimeout(() => stage.glide(`#cat-${c.id}`), 90);
  };
  const flip = (k: "list" | "filter" | "find") => {
    setPhone(window.innerWidth < 768);
    setDraft(f);
    setPanel((p) => (p === k ? null : k));
    if (k === "find") {
      setQ("");
      if (panel !== "find") setTimeout(() => input.current?.focus(), 80);
    }
  };
  const chip = (active: boolean, label: React.ReactNode, fn: () => void, key?: number) => (
    <button key={key} type="button" aria-pressed={active} onClick={fn} className={`min-h-11 rounded-[0.8rem] px-3.5 text-[0.98rem] font-bold transition-colors duration-200 ${active ? "bg-red text-white" : "bg-ink/[0.07] hover:bg-ink/[0.13]"}`}>
      {label}
    </button>
  );

  /** Lista kategorii i filtry: na komputerze rozwijają się pod paskiem, na telefonie wjeżdżają jako okno od dołu. */
  const index5 = (
    <>
      {GROUPS.map((g, i) => (
        <motion.div key={g} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.05, duration: 0.4, ease: [0.16, 1, 0.3, 1] }}>
          <p className="flex items-center gap-2.5 text-red">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${GROUP_PHOTO[g]}-s.webp`} alt="" width={44} height={44} className="h-11 w-11 object-contain" />
            <span className="big text-[1.5rem]">{tx(`menu.g.${g}`)}</span>
          </p>
          <ul className="mt-1.5">
            {seen.filter((c) => groupOf(c.id) === g).map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => goCat(c)} aria-current={c === current ? "true" : undefined} className={`flex min-h-10 w-full items-baseline justify-between gap-3 border-b border-ink/10 py-2 text-left text-[1.05rem] font-semibold leading-snug hover:text-red ${c === current ? "text-red" : ""}`}>
                  {catTitle(c.id, locale, c.title)}
                  <span className="text-[0.85rem] tabular-nums opacity-50">{c.items.length}</span>
                </button>
              </li>
            ))}
          </ul>
        </motion.div>
      ))}
    </>
  );
  const d = phone ? draft : f;
  const set = (n: Filters) => (phone ? setDraft(n) : setF(n));
  const n = phone && panel === "filter" ? menu.reduce((s, c) => s + (activeCount(d) && /^(aggiunt|sostituz)/.test(c.id) ? 0 : activeCount(d) ? c.items.filter((it) => passes(c, it, d)).length : c.items.length), 0) : total;
  const picks = (
    <>
      <div className="flex flex-wrap gap-2">
        {tags.new > 0 && chip(d.only === "new", tx("menu.f.new"), () => set({ ...d, only: d.only === "new" ? "" : "new" }))}
        {tags.offer > 0 && chip(d.only === "offer", tx("menu.f.offer"), () => set({ ...d, only: d.only === "offer" ? "" : "offer" }))}
        {chip(d.noMeat, tx("menu.f.noMeat"), () => set({ ...d, noMeat: !d.noMeat }))}
        {chip(d.noFish, tx("menu.f.noFish"), () => set({ ...d, noFish: !d.noFish }))}
        {chip(d.hot, tx("menu.f.hot"), () => set({ ...d, hot: !d.hot }))}
        {chip(d.cheap, tx("menu.f.cheap"), () => set({ ...d, cheap: !d.cheap }))}
      </div>
      <label className="mt-5 block">
        <span className="font-bold">{d.max ? tx("menu.f.max", { p: `€ ${d.max}` }) : tx("menu.f.any")}</span>
        <input type="range" min={3} max={MAX + 1} step={1} value={d.max || MAX + 1} onChange={(e) => { const v = Number(e.target.value); set({ ...d, max: v > MAX ? 0 : v }); }} className="price-range mt-1" style={{ "--p": `${(((d.max || MAX + 1) - 3) / (MAX - 2)) * 100}%` } as React.CSSProperties} />
      </label>
      <p className="mt-4 font-bold">{tx("menu.f.avoid")}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {avoidable.map((k) => chip(d.avoid.includes(k), <>{ALLERGEN_NAMES[k][locale]} <span className="font-semibold opacity-60">{k}</span></>, () => set({ ...d, avoid: d.avoid.includes(k) ? d.avoid.filter((x) => x !== k) : [...d.avoid, k] }), k))}
      </div>
      {d.avoid.length > 0 && <p className="mt-3 max-w-[60ch] text-[0.95rem]">{tx("menu.f.note")}</p>}
    </>
  );
  /** Filtry z telefonu wchodzą na listę dopiero tutaj, więc klikanie w nie nie przelicza całego menu. */
  const use = (next: Filters) => {
    setPanel(null);
    const has = (g: Group) => menu.some((c) => groupOf(c.id) === g && !/^(aggiunt|sostituz)/.test(c.id) && c.items.some((it) => passes(c, it, next)));
    if (activeCount(next) && !has(group)) {
      const g = GROUPS.find(has);
      if (g) pick(g);
    }
    if (next === f) return;
    setF(next);
    // wynik ma być widać od razu, od początku listy
    if (phone) setTimeout(() => smoothScrollTo(sill.current), 260);
  };
  const apply = (
    <>
      <button type="button" className="btn bitten flex-[2]" onClick={() => use(d)}>{tx("menu.f.show", { n })} <Next /></button>
      <button type="button" disabled={!activeCount(d)} className="btn bitten flex-1" style={{ "--btn": "var(--color-ink)" } as React.CSSProperties} onClick={() => set(NO_FILTERS)}>{tx("menu.f.clear")}</button>
    </>
  );

  return (
    <section id="menu" data-stop className="relative scroll-mt-14 text-ink md:scroll-mt-20">
      <div className="wrap pt-[clamp(1.5rem,4vw,3.5rem)]">
        <Pull size="clamp(4rem, 24vw, 15rem)" text={tx("menu.title")} className="text-red" from={50} to={110} />

        {/* pięć talerzy: wszystkie grupy widać naraz, bez przesuwania */}
        <div role="tablist" aria-label={tx("menu.choose")} className="mt-7 grid grid-cols-5 gap-1 md:mt-10 md:max-w-4xl md:gap-6">
          {GROUPS.map((g) => {
            const act = g === group && !words.length;
            return (
              <button key={g} type="button" role="tab" aria-selected={act} onClick={() => pick(g)} className={`group/plate relative flex flex-col items-center gap-2 pb-2.5 transition-opacity duration-300 ${on && !count[g] ? "opacity-30" : ""}`}>
                <motion.span className="block w-full max-w-[9.5rem]" initial={false} animate={{ scale: act ? 1.08 : 0.84, rotate: g === "drink" || g === "kitchen" ? 0 : act ? 0 : -50 }} whileTap={{ scale: 0.76 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`${GROUP_PHOTO[g]}-s.webp`} srcSet={`${GROUP_PHOTO[g]}-s.webp 176w, ${GROUP_PHOTO[g]}.webp 480w`} sizes="(min-width: 768px) 152px, 18vw" loading="lazy" alt="" width={176} height={176} className="dish-shadow w-full transition-transform duration-500 group-hover/plate:-translate-y-1" />
                </motion.span>
                <span className={`relative text-center text-[clamp(0.8rem,3.5vw,1.1rem)] font-bold leading-tight transition-colors ${act ? "text-red" : ""}`}>
                  {tx(`menu.g.${g}`)}
                  {on > 0 && <span className="ml-1 font-semibold tabular-nums opacity-60">{count[g]}</span>}
                  {act && <motion.span layoutId="plate-on" className="absolute inset-x-0 -bottom-2.5 mx-auto block h-1 w-8 rounded-full bg-red" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                </span>
              </button>
            );
          })}
        </div>
        <Banner className="mt-6 w-full md:max-w-lg" />
        {/* nowości i okazje pod ręką, ale tylko wtedy, gdy naprawdę jakieś są */}
        {tags.new + tags.offer > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            {(["new", "offer"] as const).filter((t) => tags[t]).map((t) => (
              <button key={t} type="button" aria-pressed={f.only === t} onClick={() => tagged(t)} className={`flex min-h-12 items-center gap-2.5 rounded-[0.95rem] px-4 text-[1.05rem] font-bold transition-colors duration-300 ${f.only === t ? "bg-red text-white" : "bg-amber text-ink"}`}>
                {tx(`menu.f.${t}`)}
                <span className="tabular-nums opacity-60">{tags[t]}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-4 md:mt-6">
        <div ref={sill} aria-hidden="true" className="h-px" />
        <div ref={bar} className={`sticky top-0 z-20 transition-shadow duration-300 ${stuck || panel ? "dough" : ""} ${stuck || panel ? "shadow-[0_12px_24px_-18px_rgb(33_9_11/0.5)]" : ""}`}>
          <div className={`wrap flex h-[4.4rem] items-center gap-2 transition-[padding] duration-300 ${stuck ? "md:!pr-[clamp(6.4rem,11vw,9.5rem)]" : ""}`}>
            <AnimatePresence mode="popLayout" initial={false}>
              {panel === "find" ? (
                <motion.div key="find" className="min-w-0 flex-1 md:max-w-sm" initial={{ opacity: 0, scaleX: 0.4 }} animate={{ opacity: 1, scaleX: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} style={{ originX: 1 }} transition={{ duration: 0.25 }}>
                  <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" placeholder={tx("menu.search")} aria-label={tx("menu.search")} className="field" />
                </motion.div>
              ) : (
                <motion.button
                  key="list"
                  type="button"
                  aria-expanded={panel === "list"}
                  onClick={() => flip("list")}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0, transition: { duration: 0.1 } }}
                  className="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-[0.9rem] bg-ink px-4 text-left font-bold text-white md:max-w-sm"
                >
                  <span className="min-w-0 flex-1 truncate">{current ? catTitle(current.id, locale, current.title) : tx(`menu.g.${group}`)}</span>
                  <Next className={`!h-3.5 !w-4 transition-transform duration-500 ${panel === "list" ? "-rotate-90" : "rotate-90"}`} />
                </motion.button>
              )}
            </AnimatePresence>
            <button type="button" aria-label={tx("menu.filter")} aria-expanded={panel === "filter"} onClick={() => flip("filter")} className={`relative grid h-12 w-12 flex-none place-items-center rounded-[0.9rem] transition-colors ${on || panel === "filter" ? "bg-red text-white" : "bg-ink/[0.08]"}`}>
              {/* suwaki, które same się przestawiają, gdy filtr działa */}
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M4 7h16M4 12h16M4 17h16" opacity=".45" />
                {[7, 12, 17].map((y, i) => (
                  <motion.circle key={y} cy={y} r="2.3" fill="currentColor" stroke="none" initial={false} animate={{ cx: on || panel === "filter" ? [16, 8, 13][i] : [9, 15, 7][i] }} transition={{ type: "spring", stiffness: 300, damping: 18, delay: i * 0.04 }} />
                ))}
              </svg>
              {on > 0 && <motion.span key={on} initial={{ scale: 0 }} animate={{ scale: 1 }} className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1 text-[0.72rem] font-bold text-white">{on}</motion.span>}
            </button>
            <button type="button" aria-label={tx("menu.search")} aria-expanded={panel === "find"} onClick={() => flip("find")} className="grid h-12 w-12 flex-none place-items-center rounded-[0.9rem] bg-ink/[0.08]">
              {/* lupa → krzyżyk */}
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                <motion.path animate={{ d: panel === "find" ? "M6 6 L18 18" : "M16 16 L21 21" }} initial={false} transition={{ type: "spring", stiffness: 300, damping: 24 }} />
                <motion.circle cx="10.5" cy="10.5" initial={false} animate={{ r: panel === "find" ? 0 : 7, opacity: panel === "find" ? 0 : 1 }} />
                <motion.path d="M18 6 L6 18" initial={false} animate={{ pathLength: panel === "find" ? 1 : 0, opacity: panel === "find" ? 1 : 0 }} />
              </svg>
            </button>
            {/* na telefonie główny przycisk wchodzi do paska, więc nic się na nic nie nakłada */}
            <button
              type="button"
              aria-label={tx("nav.open")}
              tabIndex={stuck ? 0 : -1}
              aria-hidden={!stuck}
              onClick={() => { setPanel(null); window.dispatchEvent(new CustomEvent("spabi-panel")); }}
              className="grid h-12 flex-none place-items-center overflow-hidden rounded-[0.9rem] bg-ink text-white md:hidden"
              style={{ width: stuck ? "3rem" : 0, marginLeft: stuck ? 0 : "-.5rem", opacity: stuck ? 1 : 0, transition: "width .35s var(--ease-out-expo), margin .35s var(--ease-out-expo), opacity .2s" }}
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M4 8.5h16M9 15.5h11" /></svg>
            </button>
          </div>

          <AnimatePresence>
            {!phone && (panel === "list" || panel === "filter") && (
              <motion.div
                key={panel}
                data-lenis-prevent=""
                initial={{ clipPath: "inset(0 0 100% 0)" }}
                animate={{ clipPath: "inset(0 0 -4% 0)", transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
                exit={{ clipPath: "inset(0 0 100% 0)", transition: { duration: 0.2 } }}
                className="dough absolute inset-x-0 top-full max-h-[calc(100svh-6rem)] overflow-y-auto overscroll-contain shadow-[0_30px_40px_-24px_rgb(33_9_11/0.45)]"
              >
                {panel === "list" ? (
                  <div className="wrap grid gap-x-8 gap-y-6 pb-8 pt-3 sm:grid-cols-2 lg:grid-cols-5">{index5}</div>
                ) : (
                  <div className="wrap pb-6 pt-3"><div className="max-w-3xl">
                    <p className="big text-[1.7rem] text-red">{tx("menu.filter")}</p>
                    <div className="mt-4">{picks}</div>
                    <div className="dough sticky bottom-0 mt-4 flex gap-2.5 py-3">
                      {apply}
                    </div>
                  </div></div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <AnimatePresence>
          {phone && panel === "filter" && <Sheet key="filter" title={tx("menu.filter")} close={() => use(draft)} foot={apply}>{picks}</Sheet>}
          {phone && panel === "list" && <Sheet key="list" title={tx("menu.title")} close={() => setPanel(null)}><div className="grid gap-y-6">{index5}</div></Sheet>}
        </AnimatePresence>

        <div className="wrap min-h-[70svh] pb-[8vh] pt-3">
          {words.length ? (
            <div aria-live="polite">
              {hits.length === 0 && <p className="py-10 text-[1.125rem]">{tx("menu.none")}</p>}
              <ul className="grid items-start gap-x-16 lg:grid-cols-2">
                {hits.map(({ c, it }) => (
                  <Dish key={c.id + it.name} cat={c} it={it} dish={dish} setDish={setDish} hint={catTitle(c.id, locale, c.title)} />
                ))}
              </ul>
            </div>
          ) : (
            // nowa grupa wjeżdża z tej strony, po której leży jej talerz
            <div key={group + (on ? "f" : "")} className="come" style={{ "--d": dir } as React.CSSProperties}>
              {on > 0 && cats.length === 0 && (
                <div className="py-10">
                  <p className="max-w-[40ch] text-[1.125rem]">{tx("hunger.empty")}</p>
                  <button type="button" className="btn bitten mt-5" onClick={() => setF(NO_FILTERS)}>{tx("menu.f.clear")}</button>
                </div>
              )}
              {cats.map((c) => <Category key={c.id} cat={c} dish={dish} setDish={setDish} open={on > 0 || open.includes(c.id)} toggle={() => (on > 0 ? undefined : setOpen((o) => (o.includes(c.id) ? o.filter((x) => x !== c.id) : [...o, c.id])))} />)}
            </div>
          )}
          {show("photos") && <p className="mt-8 max-w-[62ch] text-[0.95rem] opacity-70">{tx("menu.photoNote")}</p>}
        </div>
      </div>
      <GoodToKnow />
    </section>
  );
}

type Open = { dish: string; setDish: React.Dispatch<React.SetStateAction<string>> };

function Category({ cat, open, toggle, dish, setDish }: Open & { cat: MenuCategory; open: boolean; toggle: () => void }) {
  const { locale, show } = useSite();
  const foot = catFootnote(cat.id, locale, cat.footnote);
  const half = Math.ceil(cat.items.length / 2);
  const peek = show("photos") ? [...new Set(cat.items.map((it) => dishPhoto(it, cat.id)?.small).filter(Boolean))].slice(0, 3) : [];
  return (
    <div id={`cat-${cat.id}`} data-cat={cat.id} className="scroll-mt-[4.6rem] border-b-2 border-ink/10 last:border-0">
      <h3>
        <button type="button" aria-expanded={open} onClick={toggle} className="group flex w-full items-center justify-between gap-3 py-4 text-left md:py-5">
          <span
            className={`big pull min-w-0 flex-1 text-[clamp(1.65rem,7.4vw,3.4rem)] transition-[font-stretch,color] duration-500 ${open ? "text-red [font-stretch:92%]" : "[font-stretch:66%] group-hover:[font-stretch:80%]"}`}
          >
            {catTitle(cat.id, locale, cat.title)}
          </span>
          {/* zamknięta kategoria zdradza, co ma w środku; przy otwarciu talerze zjeżdżają do listy */}
          <span aria-hidden="true" className="flex flex-none">
            {peek.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={src} src={src} alt="" loading="lazy" width={56} height={56} className={`-ml-5 h-12 w-12 object-contain first:ml-0 md:h-16 md:w-16 ${i === 2 ? "hidden sm:block" : ""}`} style={{ transition: `transform .5s ${i * 0.05}s var(--ease-out-expo), opacity .3s ${i * 0.05}s`, transform: open ? "translateY(46px) scale(.5) rotate(50deg)" : "none", opacity: open ? 0 : 1 }} />
            ))}
          </span>
          <Next className={`!h-5 !w-6 transition-transform duration-500 ${open ? "rotate-90 text-red" : ""}`} />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            {/* dwie osobne kolumny: rozwinięte danie nie robi dziury w sąsiedniej */}
            <div className="grid gap-x-16 pb-6 lg:grid-cols-2">
              {[cat.items.slice(0, half), cat.items.slice(half)].map((part, k) => (
                <ul key={k} className={k ? "max-lg:border-t max-lg:border-ink/10 empty:hidden" : ""}>
                  {part.map((it, n) => <Dish key={it.name} cat={cat} it={it} dish={dish} setDish={setDish} n={n} />)}
                </ul>
              ))}
            </div>
            {foot && <p className="max-w-[70ch] pb-8 text-[0.95rem] opacity-70">{foot}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Dish({ cat, it, hint, n = 0, dish, setDish }: Open & { cat: MenuCategory; it: MenuItem; hint?: string; n?: number }) {
  const { tx, locale, orderingEnabled, show } = useSite();
  const { add, inc, dec, qtyOf } = useReservation();
  const id = `${cat.id}/${it.name}`;
  const more = dish === id;
  const row = useRef<HTMLLIElement>(null);
  const key = it.slug ?? it.name;
  const qty = qtyOf(key);
  const all = effectiveAllergens(it.allergens, { name: it.name, ing: it.ing, categoryId: cat.id, categoryTitle: cat.title });
  const alt = it.price ? localPrice(it.price, locale) : null;
  const canOrder = orderingEnabled && hasAmount(it.price);
  const desc = ingredientsText(it.ing, locale);
  const note = it.note ? noteText(it.note, locale) : "";
  const name = itemName(it.name, locale, cat.id);
  const found = dishPhoto(it, cat.id);
  const photo = found && (found.own || show("photos")) ? found : null;
  const hot = !/^(dessert|dolc|gelat)/.test(cat.id) && groupOf(cat.id) !== "drink" && !/insalata|caprese|taglierino|pomodorini/i.test(it.name);
  const toggle = () => {
    const el = row.current;
    setDish(more ? "" : id);
    if (!more) hit(`dish:${it.name.slice(0, 80)}`);
    if (more || !el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // poprzednie danie zwija się nad palcem: dotknięte zostaje w miejscu, a gdy talerz się nie mieści, podjeżdża wyżej
    const at = el.getBoundingClientRect().top;
    const big = window.innerWidth < 640 ? 500 : 420;
    const goal = at + big > window.innerHeight ? Math.max(84, window.innerHeight - big) : at;
    pin(el, () => Math.min(at, goal));
  };
  // brakujące zdjęcie = pusty talerz, ale tylko tam, gdzie inne dania je mają
  const plate = !photo && show("photos") && !/^(aggiunt|sostituz)/.test(cat.id);

  return (
    <li ref={row} data-dish={id} className="rise scroll-mt-[5.4rem] border-t border-ink/10 first:border-0" style={{ animationDelay: `${Math.min(n, 9) * 32}ms` }}>
      <button type="button" aria-expanded={more} onClick={toggle} className={`group grid w-full items-center gap-x-4 py-3 text-left ${photo || plate ? "grid-cols-[4.9rem_1fr_auto]" : "grid-cols-[1fr_auto]"}`}>
        {(photo || plate) && (
          <span className="relative block h-[4.9rem] w-[4.9rem]" style={{ transition: "transform .5s var(--ease-out-expo), opacity .25s", transform: more && photo ? "translateY(26px) scale(1.25)" : "none", opacity: more && photo ? 0 : 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo?.small ?? EMPTY_PLATE} alt="" loading="lazy" width={78} height={78} className={`${photo?.round || plate ? "dish-round" : ""} h-full w-full transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] ${photo?.own ? "rounded-[1rem] object-cover" : "object-contain"} ${/^(pizz|calz)/.test(cat.id) ? "group-hover:rotate-[60deg]" : "group-hover:scale-110"} ${plate ? "opacity-45" : ""}`} />
          </span>
        )}
        <span className="min-w-0 self-center">
          <span className="pull font-display text-[1.2rem] font-bold leading-tight [font-stretch:84%] group-hover:text-red group-hover:[font-stretch:98%] group-aria-expanded:text-red group-aria-expanded:[font-stretch:98%]">
            {name}
          </span>
          {it.tag && <span className="ml-2 inline-block -translate-y-0.5 rounded-[0.5rem] bg-amber px-2 py-0.5 text-[0.8rem] font-bold leading-tight">{tx(`menu.f.${it.tag}`)}</span>}
          {all.length > 0 && <span className="ml-2 whitespace-nowrap align-super text-[0.72rem] font-semibold tracking-wide opacity-60">{all.map(allergenLabel).join(" ")}</span>}
          {(desc || note || hint) && (
            <span className="mt-1 block max-w-[52ch] text-[0.98rem] leading-snug opacity-75">
              {[desc, note].filter(Boolean).join(", ")}
              {hint && <span className="block text-red opacity-100">{hint}</span>}
            </span>
          )}
        </span>
        {it.price && (
          <span className="self-start pt-3 text-right tabular-nums">
            <span className={`block whitespace-nowrap text-[1.08rem] font-bold ${it.oldPrice ? "text-red" : ""}`}>{euroPrice(it.price)}</span>
            {it.oldPrice && <s className="block text-[0.92rem] opacity-80">{euroPrice(it.oldPrice)}</s>}
            {alt && <span className="block text-[0.85rem] opacity-60">{alt}</span>}
          </span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {(more || qty > 0) && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3 pb-6 pt-1">
              {more && photo && (
                <figure className="w-full max-w-[17.5rem]">
                  {/* talerz ląduje na stole: z miniatury do pełnego rozmiaru, z obrotem */}
                  <motion.div className="relative" initial={{ scale: 0.28, x: -90, y: -70, rotate: -70 }} animate={{ scale: 1, x: 0, y: 0, rotate: 0 }} transition={{ type: "spring", stiffness: 190, damping: 20 }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.src} alt={name} width={480} height={480} className={`dish-shadow w-full ${photo.own ? "aspect-[4/3] rounded-[1.2rem] object-cover" : ""}`} />
                    {hot && !photo.own && [22, 42, 60].map((x, i) => <span key={x} aria-hidden="true" className="steam" style={{ left: `${x}%`, animationDelay: `${0.5 + i * 1.1}s` }} />)}
                  </motion.div>
                  {!photo.own && <figcaption className="mt-1.5 text-center text-[0.82rem] opacity-60">{tx("menu.photo")}</figcaption>}
                </figure>
              )}
              {more && (
                <p className="min-w-[14rem] flex-1 text-[0.95rem]">
                  {all.length ? (
                    <>
                      <span className="font-bold">{tx("menu.contains")}</span> {all.map((n) => `${ALLERGEN_NAMES[n]?.[locale].toLowerCase()} (${allergenLabel(n)})`).join(", ")}
                    </>
                  ) : (
                    tx("menu.noAllergens")
                  )}
                </p>
              )}
              {canOrder && (
                <span className="flex items-center gap-1">
                  {qty > 0 && (
                    <>
                      <button type="button" aria-label="-1" onClick={() => dec(key)} className="grid h-11 w-11 place-items-center rounded-[0.8rem] bg-ink/10 text-xl font-bold">−</button>
                      <span className="w-8 text-center text-lg font-bold tabular-nums">{qty}</span>
                    </>
                  )}
                  <button
                    type="button"
                    aria-label="+1"
                    onClick={() => (qty ? inc(key) : add({ key, name: it.name, price: euroPrice(it.price!) }))}
                    className="bitten grid h-11 w-11 place-items-center rounded-[0.8rem] bg-red text-xl font-bold text-white"
                  >
                    +
                  </button>
                </span>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}
