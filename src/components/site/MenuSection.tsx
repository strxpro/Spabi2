"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LOCALES } from "@/i18n/config";
import { ALLERGEN_NAMES, allergenLabel, effectiveAllergens } from "@/lib/allergens";
import { euroPrice, hasAmount, localPrice } from "@/lib/currency";
import { ING, ingredientsText } from "@/lib/ingredients";
import { catFootnote, catTitle } from "@/lib/menuCategories";
import type { MenuCategory, MenuItem } from "@/lib/menuData";
import { itemName, itemNameAll } from "@/lib/menuItems";
import { noteText } from "@/lib/menuNotes";
import { useSite } from "@/lib/MenuProvider";
import { useReservation } from "@/lib/ReservationProvider";
import { Next, Pull } from "./bits";
import GoodToKnow from "./GoodToKnow";

/**
 * CAŁE MENU, przestawione: 29 kategorii w 5 grupach.
 * Grupa → kategorie jako wielkie słowa → dotknięcie rozciąga słowo i rozwija dania.
 * Szukajka działa po nazwie i składnikach, we wszystkich sześciu językach naraz.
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

export default function MenuSection() {
  const { tx, menu, locale, show } = useSite();
  const [group, setGroup] = useState<Group>("pizza");
  const [dir, setDir] = useState(1);
  const [open, setOpen] = useState<string | null>("pizze-speciali");
  const [find, setFind] = useState(false);
  const [q, setQ] = useState("");
  const [stuck, setStuck] = useState(false);
  const sill = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);

  // pasek dostaje własne tło dopiero, gdy się przyklei
  useEffect(() => {
    const el = sill.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // wybrana grupa zawsze w całości widoczna, także na wąskim telefonie
  useEffect(() => {
    const box = tabs.current;
    const el = box?.querySelector<HTMLElement>("[aria-selected=true]");
    if (box && el) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [group, find, locale]);

  // słowa w opisie („birre artigianali") otwierają od razu właściwą kategorię
  useEffect(() => {
    const h = (e: Event) => {
      const cat = String((e as CustomEvent).detail?.cat ?? "");
      setQ("");
      setFind(false);
      if ((GROUPS as readonly string[]).includes(cat)) {
        const g = cat as Group;
        setGroup(g);
        setOpen(menu.find((c) => groupOf(c.id) === g)?.id ?? null);
      } else if (menu.some((c) => c.id === cat)) {
        setGroup(groupOf(cat));
        setOpen(cat);
      }
    };
    window.addEventListener("spabi-menu", h);
    return () => window.removeEventListener("spabi-menu", h);
  }, [menu]);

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

  if (!show("menu")) return null;
  const cats = menu.filter((c) => groupOf(c.id) === group);

  const pick = (g: Group) => {
    setDir(GROUPS.indexOf(g) < GROUPS.indexOf(group) ? -1 : 1);
    setGroup(g);
    setOpen(menu.find((c) => groupOf(c.id) === g)?.id ?? null);
    // jeśli czytamy środek listy, wróć na jej początek
    const el = bar.current;
    if (el && el.getBoundingClientRect().top <= 1) {
      const y = (el.parentElement?.getBoundingClientRect().top ?? 0) + window.scrollY;
      window.scrollTo({ top: y });
    }
  };

  return (
    <section id="menu" data-stop className="relative scroll-mt-14 md:scroll-mt-20 text-ink">
      <div className="wrap pt-[clamp(1.5rem,4vw,3.5rem)]">
        <Pull size="clamp(4rem, 24vw, 15rem)" text={tx("menu.title")} className="text-red" from={50} to={110} />
      </div>

      <div className="mt-6">
        <div ref={sill} aria-hidden="true" className="h-px" />
        <div ref={bar} className={`sticky top-0 z-20 transition-shadow duration-300 ${stuck ? "dough shadow-[0_12px_24px_-18px_rgb(33_9_11/0.5)]" : ""}`}>
          <div className="wrap flex h-[4.4rem] items-center gap-2 !pr-[clamp(4.6rem,9vw,8rem)]">
            <button
              type="button"
              aria-label={tx("menu.search")}
              aria-expanded={find}
              onClick={() => {
                setFind((v) => !v);
                setQ("");
                if (!find) setTimeout(() => input.current?.focus(), 80);
              }}
              className="grid h-11 w-11 flex-none place-items-center rounded-[0.8rem] bg-ink text-white"
            >
              {/* lupa → krzyżyk */}
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
                <motion.path animate={{ d: find ? "M6 6 L18 18" : "M16 16 L21 21" }} initial={false} transition={{ type: "spring", stiffness: 300, damping: 24 }} />
                <motion.circle cx="10.5" cy="10.5" initial={false} animate={{ r: find ? 0 : 7, opacity: find ? 0 : 1 }} />
                <motion.path d="M18 6 L6 18" initial={false} animate={{ pathLength: find ? 1 : 0, opacity: find ? 1 : 0 }} />
              </svg>
            </button>
            <AnimatePresence mode="wait" initial={false}>
              {find ? (
                <motion.div key="find" className="min-w-0 flex-1" initial={{ opacity: 0, scaleX: 0.4 }} animate={{ opacity: 1, scaleX: 1 }} exit={{ opacity: 0 }} style={{ originX: 0 }} transition={{ duration: 0.25 }}>
                  <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" placeholder={tx("menu.search")} aria-label={tx("menu.search")} className="field" />
                </motion.div>
              ) : (
                <motion.div ref={tabs} key="tabs" role="tablist" className="noscroll relative flex min-w-0 flex-1 gap-1 overflow-x-auto pr-6 [mask-image:linear-gradient(90deg,#000_calc(100%-1.8rem),#0000)]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                  {GROUPS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      role="tab"
                      aria-selected={g === group}
                      onClick={() => pick(g)}
                      className={`relative h-11 flex-none rounded-[0.8rem] px-4 text-[1rem] font-bold transition-colors ${g === group ? "text-white" : "hover:text-red"}`}
                    >
                      {g === group && <motion.span layoutId="group-on" className="absolute inset-0 rounded-[0.8rem] bg-red" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                      <span className="relative whitespace-nowrap">{tx(`menu.g.${g}`)}</span>
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="wrap min-h-[70svh] pb-[10vh] pt-4">
          {words.length ? (
            <div aria-live="polite">
              {hits.length === 0 && <p className="py-10 text-[1.125rem]">{tx("menu.none")}</p>}
              <ul className="grid gap-x-16 lg:grid-cols-2">
                {hits.map(({ c, it }) => (
                  <Dish key={c.id + it.name} cat={c} it={it} hint={catTitle(c.id, locale, c.title)} />
                ))}
              </ul>
            </div>
          ) : (
            // nowa grupa wjeżdża z tej strony, po której leży jej przycisk
            <div key={group} className="come" style={{ "--d": dir } as React.CSSProperties}>
              {cats.map((c, n) => <Category key={c.id} cat={c} demo={n === 0} open={open === c.id} toggle={() => setOpen(open === c.id ? null : c.id)} />)}
            </div>
          )}
        </div>
      </div>
      <GoodToKnow />
    </section>
  );
}

function Category({ cat, open, toggle, demo }: { cat: MenuCategory; open: boolean; toggle: () => void; demo?: boolean }) {
  const { locale } = useSite();
  const foot = catFootnote(cat.id, locale, cat.footnote);
  return (
    <div id={`cat-${cat.id}`} className="scroll-mt-20 border-b-2 border-ink/10 last:border-0">
      <h3>
        <button type="button" aria-expanded={open} onClick={toggle} className="group flex w-full items-center justify-between gap-4 py-5 text-left md:py-6">
          <span
            className={`big pull text-[clamp(1.75rem,8vw,3.6rem)] transition-[font-stretch,color] duration-500 ${open ? "text-red [font-stretch:92%]" : "[font-stretch:66%] group-hover:[font-stretch:80%]"}`}
          >
            {catTitle(cat.id, locale, cat.title)}
          </span>
          <Next className={`!h-5 !w-6 transition-transform duration-500 ${open ? "rotate-90 text-red" : ""}`} />
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <ul className="grid gap-x-16 pb-6 lg:grid-cols-2">
              {cat.items.map((it, n) => (
                <Dish key={it.name} cat={cat} it={it} n={n} demo={demo && n === 0} />
              ))}
            </ul>
            {foot && <p className="max-w-[70ch] pb-8 text-[0.95rem] opacity-70">{foot}</p>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Pierwsze danie raz samo się otwiera: od razu widać, że dania można dotknąć i co znaczą cyferki. */
let shown = false;

function Dish({ cat, it, hint, n = 0, demo }: { cat: MenuCategory; it: MenuItem; hint?: string; n?: number; demo?: boolean }) {
  const { tx, locale, orderingEnabled } = useSite();
  const { add, inc, dec, qtyOf } = useReservation();
  const [more, setMore] = useState(false);
  const row = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const el = row.current;
    if (!demo || shown || !el) return;
    let id: ReturnType<typeof setTimeout>;
    const io = new IntersectionObserver(([e]) => {
      clearTimeout(id);
      if (e.isIntersecting) id = setTimeout(() => { shown = true; io.disconnect(); setMore(true); }, 900);
    }, { rootMargin: "-20% 0px -25% 0px" });
    io.observe(el);
    return () => { clearTimeout(id); io.disconnect(); };
  }, [demo]);
  const key = it.slug ?? it.name;
  const qty = qtyOf(key);
  const all = effectiveAllergens(it.allergens, { name: it.name, ing: it.ing, categoryId: cat.id, categoryTitle: cat.title });
  const alt = it.price ? localPrice(it.price, locale) : null;
  const canOrder = orderingEnabled && hasAmount(it.price);
  const desc = ingredientsText(it.ing, locale);
  const note = it.note ? noteText(it.note, locale) : "";

  return (
    <li ref={row} className="rise border-t border-ink/10 first:border-0 lg:[&:nth-child(2)]:border-0" style={{ animationDelay: `${Math.min(n, 9) * 32}ms` }}>
      <button type="button" aria-expanded={more} onClick={() => setMore((v) => !v)} className="group grid w-full grid-cols-[1fr_auto] items-baseline gap-x-5 py-4 text-left">
        <span className="min-w-0">
          <span className="pull font-display text-[1.22rem] font-bold leading-tight [font-stretch:84%] group-hover:text-red group-hover:[font-stretch:98%] group-aria-expanded:text-red group-aria-expanded:[font-stretch:98%]">
            {itemName(it.name, locale, cat.id)}
          </span>
          {all.length > 0 && <span className="ml-2 whitespace-nowrap align-super text-[0.72rem] font-semibold tracking-wide opacity-60">{all.map(allergenLabel).join(" ")}</span>}
          {(desc || note || hint) && (
            <span className="mt-1 block max-w-[52ch] text-[1rem] leading-snug opacity-75">
              {[desc, note].filter(Boolean).join(", ")}
              {hint && <span className="block text-red opacity-100">{hint}</span>}
            </span>
          )}
        </span>
        {it.price && (
          <span className="text-right tabular-nums">
            <span className="block whitespace-nowrap text-[1.1rem] font-bold">{euroPrice(it.price)}</span>
            {alt && <span className="block text-[0.85rem] opacity-60">{alt}</span>}
          </span>
        )}
      </button>
      <AnimatePresence initial={false}>
        {(more || qty > 0) && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
            <div className="flex flex-wrap items-center gap-4 pb-5">
              {more && it.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={it.photo} alt={itemName(it.name, locale, cat.id)} loading="lazy" className="aspect-[4/3] w-full max-w-sm rounded-[1.2rem] object-cover" />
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
