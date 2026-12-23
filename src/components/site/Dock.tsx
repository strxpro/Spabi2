"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LOCALES, LOCALE_META, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { useMenu, useSite } from "@/lib/MenuProvider";
import type { SiteButton } from "@/content/model";
import { HoursTable, Next, StatusLine, useAct } from "./bits";
import { useStage } from "./Stage";

/**
 * PIĘĆ PRZYCISKÓW ze szkicu klienta, zawsze pod kciukiem, plus » czyli „dalej".
 * To zarazem nagłówek i menu strony: pasek rozwija się w panel godzin albo języków.
 */

const SPOT: Record<string, string> = { menu: "menu", contatti: "contact", dove: "where", fame: "hunger", rezerwacja: "order" };
/** Tło sekcji → kolor paska, żeby zawsze się odcinał. */
const DARK = new Set(["top", "fame", "dove", "fondo"]);

export default function Dock() {
  const { buttons, label, tx, locale, info, tel, content } = useSite();
  const { setLocale } = useI18n();
  const { orderingEnabled } = useMenu();
  const stage = useStage();
  const act = useAct();
  const [panel, setPanel] = useState<null | "hours" | "lang">(null);
  const [here, setHere] = useState("top");
  const box = useRef<HTMLDivElement>(null);
  const ids = useRef<string[]>([]);

  // która sekcja jest teraz na ekranie
  useEffect(() => {
    const els = [...document.querySelectorAll<HTMLElement>("[data-stop]")];
    ids.current = els.map((e) => e.id);
    let raf = 0;
    const f = () => {
      raf = 0;
      const mid = window.innerHeight * 0.62;
      let cur = "top";
      for (const e of els) if (e.getBoundingClientRect().top <= mid) cur = e.id;
      setHere(cur);
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(f); };
    f();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
    };
  }, [orderingEnabled, content.sections]);

  useEffect(() => {
    const h = (e: Event) => setPanel((e as CustomEvent).detail);
    window.addEventListener("spabi-dock", h);
    return () => window.removeEventListener("spabi-dock", h);
  }, []);

  useEffect(() => {
    if (!panel) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setPanel(null);
    const out = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setPanel(null);
    window.addEventListener("keydown", key);
    const id = setTimeout(() => window.addEventListener("pointerdown", out), 50);
    return () => {
      clearTimeout(id);
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointerdown", out);
    };
  }, [panel]);

  const list = buttons.filter((b) => b.action !== "order" || orderingEnabled);
  const active = SPOT[here];
  const last = here === "fondo";
  const next = () => {
    const i = ids.current.indexOf(here);
    stage.glide(last ? "#top" : `#${ids.current[i + 1] ?? "menu"}`);
  };
  const dark = DARK.has(here);

  const btn = (b: SiteButton, i: number) => {
    const on = b.action === active || (b.action === "hours" && panel === "hours");
    const cls = `relative flex min-h-12 min-w-0 flex-auto items-center justify-center rounded-[0.9rem] px-[clamp(0.2rem,1.5vw,1.25rem)] text-[clamp(0.7rem,3.45vw,1rem)] font-bold leading-none transition-colors duration-300 ${on ? "text-white" : ""}`;
    const inner = (
      <>
        {on && <motion.span layoutId="dock-on" className="absolute inset-0 rounded-[0.9rem] bg-red" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
        <span className="relative whitespace-nowrap">{label(b)}</span>
      </>
    );
    if (b.action === "call") return <a key={i} href={tel} className={cls} aria-label={`${label(b)} ${info.phone}`}>{inner}</a>;
    return (
      <button
        key={i}
        type="button"
        className={cls}
        aria-current={on && b.action !== "hours" ? "true" : undefined}
        aria-expanded={b.action === "hours" ? panel === "hours" : undefined}
        onClick={(e) => (b.action === "hours" ? setPanel((p) => (p === "hours" ? null : "hours")) : (setPanel(null), act(b.action, e.currentTarget, b.url)))}
      >
        {inner}
      </button>
    );
  };

  return (
    <>
      {/* język: zawsze w tym samym miejscu, u góry po prawej */}
      <button
        type="button"
        onClick={() => setPanel((p) => (p === "lang" ? null : "lang"))}
        aria-label={tx("nav.lang")}
        aria-expanded={panel === "lang"}
        className={`fixed right-[clamp(0.75rem,4vw,3.5rem)] top-3 z-50 grid h-11 min-w-11 place-items-center rounded-[0.9rem] px-3 text-[0.95rem] font-bold transition-colors duration-500 md:top-5 ${dark ? "bg-white/15 text-white backdrop-blur-md" : "bg-white text-ink"}`}
      >
        {LOCALE_META[locale].label}
      </button>

      <motion.nav
        ref={box}
        aria-label={tx("menu.title")}
        initial={{ y: 120 }}
        animate={{ y: stage.ready ? 0 : 120 }}
        transition={{ type: "spring", stiffness: 260, damping: 28, delay: stage.ready ? 1.25 : 0 }}
        className="fixed inset-x-0 bottom-[calc(0.6rem+env(safe-area-inset-bottom))] z-50 mx-auto w-[min(calc(100vw-1.2rem),38rem)]"
      >
        <motion.div
          layout
          transition={{ layout: { type: "spring", stiffness: 380, damping: 36 } }}
          style={{ borderRadius: 20 }}
          className={`overflow-hidden p-1.5 shadow-[0_10px_40px_-8px_rgb(33_9_11/0.45)] transition-colors duration-500 ${dark ? "bg-white text-ink" : "bg-ink text-white"}`}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {panel && (
              <motion.div
                key={panel}
                layout="position"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.08, duration: 0.3 } }}
                exit={{ opacity: 0, transition: { duration: 0.12 } }}
                className="px-4 pb-4 pt-3"
              >
                {panel === "hours" ? (
                  <>
                    <p className="big text-[1.7rem]">{tx("hours.title")}</p>
                    <StatusLine className="mb-3 mt-1.5 text-[0.95rem]" />
                    <HoursTable className="text-[1.02rem]" />
                  </>
                ) : (
                  <>
                    <p className="big mb-3 text-[1.7rem]">{tx("nav.lang")}</p>
                    <ul className="grid grid-cols-2 gap-x-6">
                      {LOCALES.map((l: Locale) => (
                        <li key={l}>
                          <button
                            type="button"
                            lang={l}
                            onClick={() => { setLocale(l); setPanel(null); }}
                            className={`big pull w-full py-2.5 text-left text-[1.35rem] hover:[font-stretch:112%] ${l === locale ? "text-red" : ""} ${l === locale && !dark ? "!text-pink" : ""}`}
                          >
                            {LOCALE_META[l].native}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
          <motion.div layout="position" className="flex items-stretch gap-0.5">
            {list.map(btn)}
            <button
              type="button"
              onClick={next}
              aria-label={tx("nav.next")}
              className={`bitten grid min-h-12 w-12 flex-none place-items-center rounded-[0.9rem] ${dark ? "bg-ink text-white" : "bg-white text-red"}`}
            >
              <Next className={`!h-4 !w-5 transition-transform duration-500 ${last ? "-rotate-90" : "rotate-90"}`} />
            </button>
          </motion.div>
        </motion.div>
      </motion.nav>
    </>
  );
}
