"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { motion, useDragControls, useIsPresent } from "framer-motion";
import { useSite } from "@/lib/MenuProvider";

/**
 * OKNO OD DOŁU na telefonie: strona zostaje widoczna nad nim i stoi w miejscu, przewija się tylko środek.
 * Przyciski na dole są zawsze pod kciukiem. Zamyka je dotknięcie strony, Escape albo zsunięcie palcem za nagłówek.
 * Wkładać do <AnimatePresence>.
 */
export default function Sheet({ title, close, foot, children }: { title: string; close: () => void; foot?: React.ReactNode; children: React.ReactNode }) {
  const { tx } = useSite();
  const pull = useDragControls();
  const here = useIsPresent();
  const box = useRef<HTMLDivElement>(null);
  const shut = useRef(close);
  useEffect(() => {
    shut.current = close;
  });
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => e.key === "Escape" && shut.current();
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      back?.focus?.({ preventScroll: true });
    };
  }, []);

  // strona rusza już w chwili, gdy okno zaczyna zjeżdżać, a nie dopiero po animacji
  useEffect(() => {
    const lock = (on: boolean) => void window.dispatchEvent(new CustomEvent("spabi-scroll-lock", { detail: { lock: on } }));
    lock(here);
    return () => lock(false);
  }, [here]);

  return createPortal(
    <div className="fixed inset-0 z-[53]" role="dialog" aria-modal="true" aria-label={title}>
      <motion.button type="button" tabIndex={-1} aria-hidden="true" onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} className="absolute inset-0 cursor-default bg-night/40" />
      <motion.div
        ref={box}
        tabIndex={-1}
        initial={{ y: "102%" }}
        animate={{ y: 0, transition: { duration: 0.46, ease: [0.16, 1, 0.3, 1] } }}
        exit={{ y: "102%", transition: { duration: 0.24, ease: [0.5, 0, 0.8, 0.4] } }}
        drag="y"
        dragControls={pull}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 1 }}
        onDragEnd={(_, i) => (i.offset.y > 100 || i.velocity.y > 480) && close()}
        className="dough absolute inset-x-0 bottom-0 flex max-h-[82dvh] flex-col rounded-t-[1.6rem] text-ink shadow-[0_-24px_60px_-20px_rgb(20_4_6/.55)] !outline-none"
      >
        <div className="flex flex-none cursor-grab touch-none items-center justify-between gap-3 px-5 pb-1 pt-4" onPointerDown={(e) => !(e.target as Element).closest("button") && pull.start(e)}>
          <span aria-hidden="true" className="absolute left-1/2 top-2 h-1 w-10 -translate-x-1/2 rounded-full bg-ink/20" />
          <p className="big text-[1.7rem] text-red">{title}</p>
          <button type="button" onClick={close} aria-label={tx("nav.close")} className="-mr-2 grid h-12 w-12 place-items-center rounded-[0.9rem]">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div data-lenis-prevent="" className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 pb-5 pt-2">{children}</div>
        {foot && <div className="flex flex-none gap-2.5 border-t border-ink/10 px-4 pb-[max(.9rem,env(safe-area-inset-bottom))] pt-3">{foot}</div>}
      </motion.div>
    </div>,
    document.body
  );
}
