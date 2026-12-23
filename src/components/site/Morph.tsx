"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useSite } from "@/lib/MenuProvider";

/**
 * MORF: kliknięty kafelek albo przycisk sam rośnie i zmienia się w okno z treścią, a przy zamykaniu wraca na swoje miejsce.
 * Rośnie obrys (clip-path), nie skala, więc litery i ramka się nie rozciągają.
 * To prawdziwy <dialog>: fokus zostaje w środku, Escape i dotknięcie obok zamykają.
 */
export default function Morph({ face, title, children, className = "", style, event }: {
  /** to, co widać na przycisku */
  face: React.ReactNode;
  title: string;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  /** nazwa zdarzenia okna, które też otwiera to okno (np. regulamin z formularza zamówienia) */
  event?: string;
}) {
  const { tx } = useSite();
  const btn = useRef<HTMLButtonElement>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const skin = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const leaving = useRef(false);

  useEffect(() => {
    if (!event) return;
    const h = () => setOpen(true);
    window.addEventListener(event, h);
    return () => window.removeEventListener(event, h);
  }, [event]);

  /** Okno skurczone do kształtu przycisku, w miejscu przycisku. */
  const small = useCallback((): Keyframe => {
    const p = box.current!;
    const at = p.getAnimations().length ? null : p.getBoundingClientRect();
    const w = p.offsetWidth, h = p.offsetHeight;
    const cx = at ? at.left + at.width / 2 : window.innerWidth / 2, cy = at ? at.top + at.height / 2 : window.innerHeight / 2;
    const b = btn.current?.getBoundingClientRect();
    if (!b || !b.width || b.bottom < 0 || b.top > window.innerHeight) return { transform: `translate(0, ${window.innerHeight * 0.6}px)`, clipPath: `inset(${h * 0.4}px ${w * 0.3}px round 24px)` };
    return {
      transform: `translate(${b.left + b.width / 2 - cx}px, ${b.top + b.height / 2 - cy}px)`,
      clipPath: `inset(${(h - b.height) / 2}px ${(w - b.width) / 2}px round ${getComputedStyle(btn.current!).borderTopLeftRadius})`,
    };
  }, []);

  useLayoutEffect(() => {
    const d = dlg.current, p = box.current, s = skin.current, b = btn.current;
    if (!open || !d || !p || !s) return;
    leaving.current = false;
    const from = document.activeElement as HTMLElement | null; // fokus wraca tam, skąd otwarto okno
    d.showModal();
    window.dispatchEvent(new CustomEvent("spabi-scroll-lock", { detail: { lock: true } }));
    if (b) {
      const c = getComputedStyle(b);
      s.style.background = c.backgroundColor === "rgba(0, 0, 0, 0)" ? "var(--color-ink)" : c.backgroundColor;
      s.style.color = c.color;
      const f = s.firstElementChild as HTMLElement;
      f.style.width = `${b.offsetWidth}px`;
      f.style.height = `${b.offsetHeight}px`;
      f.style.font = c.font;
    }
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      if (b) b.style.visibility = "hidden";
      p.animate([small(), { transform: "none", clipPath: "inset(0px 0px round 26px)" }], { duration: 620, easing: "cubic-bezier(.2,1.08,.28,1)" });
      s.animate([{ opacity: 1 }, { opacity: 1, offset: 0.18 }, { opacity: 0 }], { duration: 420, easing: "ease-out", fill: "both" });
      dim.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, fill: "both" });
    } else s.style.opacity = "0";
    return () => {
      if (b) b.style.visibility = "";
      (from && from !== document.body && from.isConnected ? from : b)?.focus({ preventScroll: true });
      window.dispatchEvent(new CustomEvent("spabi-scroll-lock", { detail: { lock: false } }));
    };
  }, [open, small]);

  const close = () => {
    if (leaving.current) return;
    leaving.current = true;
    const p = box.current, s = skin.current;
    const end = () => {
      dlg.current?.close();
      setOpen(false);
    };
    if (!p || !s || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return end();
    const now = getComputedStyle(p);
    const from = { transform: now.transform, clipPath: now.clipPath === "none" ? "inset(0px 0px round 26px)" : now.clipPath };
    p.getAnimations().forEach((a) => a.cancel());
    s.animate([{ opacity: 0 }, { opacity: 1, offset: 0.7 }, { opacity: 1 }], { duration: 380, fill: "both" });
    dim.current?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: "both" });
    p.animate([from, small()], { duration: 400, easing: "cubic-bezier(.5,0,.15,1)", fill: "both" }).onfinish = end;
  };

  return (
    <>
      <button ref={btn} type="button" aria-haspopup="dialog" onClick={() => setOpen(true)} className={className} style={style}>
        {face}
      </button>
      {open &&
        createPortal(
          <dialog
            ref={dlg}
            aria-label={title}
            onCancel={(e) => { e.preventDefault(); close(); }}
            className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-transparent"
          >
            <div ref={dim} onClick={close} aria-hidden="true" className="absolute inset-0 bg-night/75" />
            <div className="pointer-events-none grid h-full place-items-center p-3">
              <div ref={box} className="dough pointer-events-auto relative flex max-h-[88svh] w-full max-w-[38rem] flex-col overflow-hidden rounded-[26px] text-ink">
                <div className="flex flex-none items-start justify-between gap-4 pl-7 pr-5 pt-6">
                  <h2 className="big pt-1 text-[clamp(1.9rem,8vw,2.8rem)] text-red [overflow-wrap:anywhere]">{title}</h2>
                  <button type="button" onClick={close} aria-label={tx("nav.close")} className="grid h-12 w-12 flex-none place-items-center rounded-[0.9rem] bg-ink text-white">
                    <svg viewBox="0 0 24 24" className="h-5 w-5" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg>
                  </button>
                </div>
                <div data-lenis-prevent="" tabIndex={0} className="morph-body min-h-0 flex-1 overflow-y-auto overscroll-contain px-7 pb-9 pt-4 outline-none">{children}</div>
                <div ref={skin} aria-hidden="true" className="pointer-events-none absolute inset-0 grid place-items-center">
                  <div className={`${className} pointer-events-none`}>{face}</div>
                </div>
              </div>
            </div>
          </dialog>,
          document.body
        )}
    </>
  );
}
