"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import CountryFlag from "@/components/CountryFlag";
import { LOCALES, LOCALE_FLAG, LOCALE_META, type Locale } from "@/i18n/config";
import { useI18n } from "@/i18n/I18nProvider";
import { useHere } from "@/lib/here";
import { useSite } from "@/lib/MenuProvider";
import type { SiteButton } from "@/content/model";
import { HoursTable, Next, StatusLine, useAct } from "./bits";
import { useStage } from "./Stage";

/**
 * NAGŁÓWEK, trzy stany zamiast paska pełnego przycisków:
 *  hero  → sam przycisk w rogu, niebo zostaje puste,
 *  menu  → ten sam przycisk obok kategorii, nic nie zasłania dań,
 *  reszta → z przycisku wysuwa się kapsuła z logo i „Menù"; znika przy czytaniu w dół, wraca przy ruchu w górę.
 * Pięć przycisków klienta czeka w panelu, który wysuwa się z prawej i zajmuje tylko część ekranu.
 * Zamyka go dotknięcie strony obok albo odsunięcie palcem w bok.
 */
export default function Header() {
  const { buttons, label, tx, locale, info, img, show, orderingEnabled } = useSite();
  const { setLocale } = useI18n();
  const stage = useStage();
  const act = useAct();
  const here = useHere();
  const [up, setUp] = useState(true);
  const [open, setOpen] = useState(false);
  const [hours, setHours] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const pull = useDragControls();

  useEffect(() => {
    let raf = 0;
    let last = window.scrollY;
    const f = () => {
      raf = 0;
      const y = window.scrollY;
      if (Math.abs(y - last) > 10) {
        setUp(y < last);
        last = y;
      }
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(f); };
    f();
    window.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", on);
    };
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    stage.lock(false);
    burger.current?.focus({ preventScroll: true });
  }, [stage]);

  const reveal = useCallback((withHours = false) => {
    setHours(withHours);
    setOpen(true);
    stage.lock(true);
  }, [stage]);

  // „Aperti a pranzo e cena" i „menù multilingue" w opisie otwierają ten sam panel
  useEffect(() => {
    const h = (e: Event) => reveal((e as CustomEvent).detail === "hours");
    window.addEventListener("spabi-panel", h);
    return () => window.removeEventListener("spabi-panel", h);
  }, [reveal]);

  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      const f = [...(root.current?.querySelectorAll<HTMLElement>("[data-sheet] a, [data-sheet] button, [data-burger]") ?? [])];
      if (!f.length) return;
      const i = f.indexOf(document.activeElement as HTMLElement);
      e.preventDefault();
      f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open, close]);

  const mode = open || here === "top" ? "bare" : here === "menu" ? "menu" : "cap";
  const cap = mode === "cap";
  const hidden = cap && !up;
  const list = buttons.filter((b) => b.action !== "order" || orderingEnabled);

  const press = (b: SiteButton, el: Element) => {
    if (b.action === "hours") return setHours((v) => !v);
    if (b.action === "call" || b.action === "link" || b.action === "order") {
      act(b.action, el, b.url);
      return close();
    }
    act(b.action, el, b.url);
    // panel znika dopiero pod sosem, więc nic nie miga
    setTimeout(close, 390);
  };

  return (
    <div ref={root}>
      <AnimatePresence>
        {open && (
          <>
            <motion.div key="dim" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="fixed inset-0 z-[48] bg-night/45" aria-hidden="true" />
            <motion.div
              key="sheet"
              data-sheet=""
              role="dialog"
              aria-modal="true"
              aria-label={tx("nav.open")}
              data-lenis-prevent=""
              initial={{ x: "112%" }}
              animate={{ x: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }}
              exit={{ x: "112%", transition: { duration: 0.26, ease: [0.5, 0, 0.8, 0.4] } }}
              drag="x"
              dragControls={pull}
              dragListener={false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0, right: 1 }}
              dragDirectionLock
              onPointerDown={(e: React.PointerEvent) => e.pointerType !== "mouse" && pull.start(e)}
              onDragEnd={(_, i) => (i.offset.x > 90 || i.velocity.x > 420) && close()}
              className="fixed right-2.5 top-2.5 z-[49] flex max-h-[calc(100dvh-1.25rem)] w-[min(19rem,80vw)] touch-pan-y flex-col overflow-y-auto overscroll-contain rounded-[1.4rem] bg-ink px-5 pb-2 pt-1.5 text-white shadow-[0_30px_70px_-20px_rgb(0_0_0/.7)] md:right-[clamp(1rem,3.4vw,3rem)] md:w-[22rem] md:px-6"
            >
              <StatusLine className="min-h-11 max-w-[calc(100%-3.6rem)] text-[0.92rem] font-semibold leading-tight" />
              <ul className="pb-2 pt-3">
                {list.map((b, i) => (
                  <motion.li key={i} initial={{ opacity: 0, x: 26 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.035, duration: 0.42, ease: [0.16, 1, 0.3, 1] }}>
                    <button
                      type="button"
                      onClick={(e) => press(b, e.currentTarget)}
                      aria-expanded={b.action === "hours" ? hours : undefined}
                      className="group flex min-h-[3.3rem] w-full items-center gap-3 border-b border-white/12 py-1.5 text-left"
                    >
                      <span className={`big pull min-w-0 flex-1 text-[clamp(1.55rem,7.4vw,2.1rem)] [font-stretch:80%] group-hover:text-pink ${b.action === "menu" ? "text-pink" : ""}`}>{label(b)}</span>
                      <Next className={`!h-4 !w-5 transition-transform duration-500 ${b.action === "hours" && hours ? "rotate-90" : ""}`} />
                    </button>
                    {b.action === "hours" && (
                      <AnimatePresence initial={false}>
                        {hours && (
                          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                            <HoursTable className="pb-3 pt-1 text-[1.02rem]" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    )}
                  </motion.li>
                ))}
              </ul>
              <div role="group" aria-label={tx("nav.lang")} className="flex flex-none justify-between">
                {LOCALES.map((l: Locale) => (
                  <button
                    key={l}
                    type="button"
                    lang={l}
                    title={LOCALE_META[l].native}
                    aria-label={LOCALE_META[l].native}
                    aria-pressed={l === locale}
                    onClick={() => setLocale(l)}
                    className="group relative grid h-14 flex-1 place-items-center"
                  >
                    {l === locale && <motion.span layoutId="lang-on" className="absolute bottom-0 h-1 w-7 rounded-full bg-pink" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                    <span className={`flag block transition-transform duration-300 group-hover:-translate-y-1 ${l === locale ? "flag-on scale-110" : "opacity-80 group-hover:opacity-100"}`}>
                      <CountryFlag iso={LOCALE_FLAG[l]} className="block h-[1.35rem] w-auto" />
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <header
        data-open={open || undefined}
        className="site-head pointer-events-none fixed left-2.5 right-2.5 top-2.5 z-50 flex h-14 items-center justify-end gap-1.5 p-1.5 transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] md:left-auto md:right-[clamp(1rem,3.4vw,3rem)] md:top-2.5 md:w-[26rem]"
        style={{ transform: hidden ? "translateY(-150%)" : "none" }}
        inert={hidden || undefined}
      >
        {/* kapsuła wysuwa się z przycisku w lewo */}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-ink shadow-[0_10px_34px_-10px_rgb(0_0_0/0.55)]"
          style={{ clipPath: cap ? "inset(0 0 0 0 round 1.15rem)" : "inset(6px 6px 6px calc(100% - 5rem) round .9rem)", opacity: cap ? 1 : 0, transition: `clip-path .55s cubic-bezier(.16,1,.3,1), opacity .2s ${cap ? 0 : 0.18}s`, borderRadius: "1.15rem" }}
        />
        <button
          type="button"
          tabIndex={cap ? 0 : -1}
          aria-hidden={!cap}
          aria-label="Spabi Next"
          onClick={() => stage.glide("#top")}
          className="relative mr-auto pl-2.5"
          style={{ opacity: cap ? 1 : 0, transform: cap ? "none" : "translateX(26px)", pointerEvents: cap ? "auto" : "none", transition: `opacity .3s ${cap ? 0.12 : 0}s, transform .55s cubic-bezier(.16,1,.3,1)` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={img("logoNight")} alt="" width={882} height={308} className="h-11 w-auto" />
        </button>
        {show("menu") && (
          <button
            type="button"
            tabIndex={cap ? 0 : -1}
            aria-hidden={!cap}
            onClick={(e) => act("menu", e.currentTarget)}
            className="bitten relative h-11 rounded-[0.85rem] bg-red px-5 font-bold text-white"
            style={{ opacity: cap ? 1 : 0, transform: cap ? "none" : "translateX(18px)", pointerEvents: cap ? "auto" : "none", transition: `--bite .28s var(--ease-chomp), opacity .25s ${cap ? 0.06 : 0}s, transform .5s cubic-bezier(.16,1,.3,1)` }}
          >
            {tx("menu.title")}
          </button>
        )}
        <button
          ref={burger}
          type="button"
          data-burger=""
          onClick={() => (open ? close() : reveal())}
          aria-expanded={open}
          aria-label={open ? tx("nav.close") : `${tx("nav.open")}, ${tx("nav.lang")}: ${LOCALE_META[locale].native}`}
          className={`pointer-events-auto relative flex h-11 items-center gap-2.5 rounded-[0.85rem] px-3.5 font-bold text-white transition-[background-color,opacity,transform] duration-500 ${mode === "menu" ? "bg-ink" : "bg-white/20"}`}
          style={{ opacity: stage.ready ? 1 : 0, transform: stage.ready ? "none" : "translateY(-60px)" }}
        >
          <AnimatePresence initial={false} mode="popLayout">
            {!open && (
              <motion.span key={locale} aria-hidden="true" initial={{ rotateY: -90, opacity: 0 }} animate={{ rotateY: 0, opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="corner-flag flag block">
                <CountryFlag iso={LOCALE_FLAG[locale]} className="block h-[1.15rem] w-auto" />
              </motion.span>
            )}
          </AnimatePresence>
          {/* dwie kreski → krzyżyk */}
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true">
            <motion.path initial={false} animate={{ d: open ? "M6 6 L18 18" : "M4 8.5 L20 8.5" }} transition={{ type: "spring", stiffness: 320, damping: 24 }} />
            <motion.path initial={false} animate={{ d: open ? "M6 18 L18 6" : "M9 15.5 L20 15.5" }} transition={{ type: "spring", stiffness: 320, damping: 24 }} />
          </svg>
        </button>
      </header>
    </div>
  );
}
