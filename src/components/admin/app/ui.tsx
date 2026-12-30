"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";

/** Klocki panelu: jeden wygląd arkusza, przełącznika, wyboru i ikon w całej aplikacji. */

export type Json = Record<string, unknown> & { ok?: boolean; error?: string };
export type Desk = {
  secret: string;
  api: <T = Json>(path: string, body?: unknown, method?: string) => Promise<T & Json>;
  say: (text: string, bad?: boolean) => void;
  /** otwiera osobę, danie albo ekran ustawień z dowolnego miejsca */
  open: (to: Goto) => void;
};
export type Goto = { tab: "oggi" | "menu" | "spabi" | "persone" | "sito"; person?: string; dish?: number; page?: string; ask?: string };
export const DeskCtx = createContext<Desk>(null as unknown as Desk);
export const useDesk = () => useContext(DeskCtx);

export const spring = { type: "spring", stiffness: 380, damping: 34 } as const;
export const soft = { duration: 0.42, ease: [0.16, 1, 0.3, 1] } as const;

/* ── ikony: jedna kreska, jedna grubość ── */
const PATHS: Record<string, React.ReactNode> = {
  oggi: <path d="M4 20V11M10 20V4M16 20v-7M22 20H2" />,
  menu: <><path d="M12 21 3.5 6.5C8.5 3 15.5 3 20.5 6.500Z" /><path d="M9.3 9.300h.01M14 8.500h.01M12 13.500h.01" strokeWidth="3.2" /></>,
  persone: <><circle cx="9" cy="8" r="3.6" /><path d="M2.5 20c.6-4 3.2-6 6.5-6s5.9 2 6.5 6M16 4.800a3.6 3.6 0 0 1 0 6.600M18.2 14.600c2 .8 3.1 2.6 3.4 5.4" /></>,
  sito: <><path d="M3 7h10M19 7h2M3 17h2M11 17h10" /><circle cx="16" cy="7" r="2.8" /><circle cx="8" cy="17" r="2.8" /></>,
  find: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  x: <path d="M5 5l14 14M19 5 5 19" />,
  plus: <path d="M12 4v16M4 12h16" />,
  back: <path d="M15 5l-7 7 7 7" />,
  go: <path d="M9 5l7 7-7 7" />,
  up: <path d="M12 20V5M5.5 11.5 12 5l6.5 6.5" />,
  mic: <><rect x="8.5" y="3" width="7" height="11.5" rx="3.5" /><path d="M5 11.500a7 7 0 0 0 14 0M12 18.500V21.5" /></>,
  photo: <><path d="M3 8.500A2.5 2.5 0 0 1 5.5 6H8l1.5-2h5L16 6h2.500A2.5 2.5 0 0 1 21 8.500v8a2.5 2.5 0 0 1-2.5 2.500h-13A2.5 2.5 0 0 1 3 16.500Z" /><circle cx="12" cy="12.5" r="3.5" /></>,
  phone: <path d="M6 3h3l1.5 5-2 1.500a12 12 0 0 0 6 6l1.5-2 5 1.500v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 5.2 2 2 0 0 1 6 3Z" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m4 7 8 6.500L20 7" /></>,
  trash: <path d="M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13" />,
  eye: <><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" /><circle cx="12" cy="12" r="2.8" /></>,
  off: <path d="M4 4l16 16M9.5 5.900A9.8 9.8 0 0 1 12 5.500c6 0 9.5 6.5 9.5 6.500a17 17 0 0 1-3 3.700M6.3 7.500A16 16 0 0 0 2.5 12S6 18.5 12 18.500a9 9 0 0 0 3.7-.8" />,
  lock: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.5" /></>,
  open: <><rect x="4.5" y="10.5" width="15" height="10" rx="2.5" /><path d="M8 10.500V8a4 4 0 0 1 7.6-1.7" /></>,
  bell: <path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.5 2h-15ZM10 21h4" />,
  undo: <path d="M8 5 4 9l4 4M4 9h10a5.5 5.5 0 0 1 0 11h-3" />,
  tag: <><path d="M3.5 11.500V4.500a1 1 0 0 1 1-1h7l9 9-8 8Z" /><path d="M8 8h.01" strokeWidth="3.2" /></>,
  text: <path d="M5 6.500V5h14v1.500M12 5v14M9 19h6" />,
  clock: <><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5.200l3.2 2" /></>,
  color: <><path d="M12 3.500s6.5 6.8 6.5 11a6.5 6.5 0 0 1-13 0c0-4.2 6.5-11 6.5-11Z" /></>,
  grid: <><rect x="3.5" y="4" width="17" height="6" rx="2" /><rect x="3.5" y="14" width="17" height="6" rx="2" /></>,
  note: <path d="M5 4h14v10l-5 6H5ZM14 20v-6h5" />,
  dots: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3.6" />,
  check: <path d="m4.5 12.5 5 5.500L20 6.5" />,
  chart: <path d="M4 4v16h16M8 15l4-5 3 3 5-7" />,
  door: <path d="M14 4H6v16h8M10.5 12H21M17.5 8.5 21 12l-3.5 3.5" />,
  site: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.500c3 3 3 14 0 17M12 3.500c-3 3-3 14 0 17" /></>,
};
export function Icon({ n, className = "h-6 w-6" }: { n: keyof typeof PATHS | string; className?: string }) {
  return <svg viewBox="0 0 24 24" className={`flex-none ${className}`} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[n]}</svg>;
}

/* ── arkusz wyjeżdżający z dołu, ściągany palcem ── */
let sheets = 0;
export function Sheet({ open, close, title, side, children, foot, tall }: { open: boolean; close: () => void; title?: React.ReactNode; side?: React.ReactNode; children: React.ReactNode; foot?: React.ReactNode; tall?: boolean }) {
  const drag = useDragControls();
  const [ready, setReady] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setReady(true), []);
  useEffect(() => {
    if (!open) return;
    sheets++;
    document.documentElement.classList.add("locked");
    const key = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", key);
    return () => {
      if (--sheets === 0) document.documentElement.classList.remove("locked");
      window.removeEventListener("keydown", key);
    };
  }, [open, close]);
  if (!ready) return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div data-panel="" className="fixed inset-0 z-[70] flex items-end justify-center md:items-center md:p-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.22 }} onClick={close} className="absolute inset-0 bg-ink/50" />
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%", transition: { duration: 0.24, ease: [0.5, 0, 0.8, 0.4] } }}
            transition={{ type: "spring", stiffness: 340, damping: 36 }}
            drag="y"
            dragListener={false}
            dragControls={drag}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.02, bottom: 0.7 }}
            onDragEnd={(_, i) => (i.offset.y > 110 || i.velocity.y > 600) && close()}
            className={`relative flex w-full flex-col rounded-t-[1.75rem] bg-dough text-ink md:max-w-[36rem] md:rounded-[1.75rem] ${tall ? "h-[94dvh] md:h-[86dvh]" : "max-h-[92dvh] md:max-h-[86dvh]"}`}
          >
            <div onPointerDown={(e) => !(e.target as Element).closest("button, a, input") && drag.start(e)} className="flex-none touch-none px-5 pb-2 pt-2.5">
              <span className="mx-auto mb-2 block h-1.5 w-11 rounded-full bg-ink/15 md:invisible" />
              <div className="flex min-h-12 items-center gap-3">
                <h2 className="font-display min-w-0 flex-1 text-[1.6rem] [overflow-wrap:anywhere]">{title}</h2>
                {side}
                <button type="button" onClick={close} aria-label="Chiudi" className="grid h-11 w-11 flex-none place-items-center rounded-full bg-ink/[0.07]"><Icon n="x" className="h-5 w-5" /></button>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]">{children}</div>
            {foot && <div className="flex-none border-t border-ink/10 bg-dough px-5 pb-[max(.9rem,env(safe-area-inset-bottom))] pt-3 md:rounded-b-[1.75rem]">{foot}</div>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)} className={`relative h-8 w-[3.25rem] flex-none rounded-full transition-colors duration-300 ${on ? "bg-basil" : "bg-ink/20"}`}>
      <motion.span className="absolute top-1 block h-6 w-6 rounded-full bg-white" initial={false} animate={{ left: on ? 24 : 4 }} transition={spring} />
    </button>
  );
}

export function Seg<T extends string | number>({ id, value, set, items }: { id: string; value: T; set: (v: T) => void; items: readonly (readonly [T, string])[] }) {
  return (
    <div role="radiogroup" className="flex gap-1 rounded-[1rem] bg-ink/[0.07] p-1">
      {items.map(([v, l]) => (
        <button key={String(v)} type="button" role="radio" aria-checked={v === value} onClick={() => set(v)} className={`relative min-h-10 flex-1 rounded-[0.8rem] px-3 text-[0.98rem] font-bold transition-colors duration-200 ${v === value ? "text-white" : ""}`}>
          {v === value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[0.8rem] bg-ink" transition={spring} />}
          <span className="relative">{l}</span>
        </button>
      ))}
    </div>
  );
}

export const chip = (on: boolean) => `min-h-11 flex-none rounded-[0.9rem] px-4 text-[0.98rem] font-bold transition-colors duration-200 ${on ? "bg-ink text-white" : "bg-white"}`;
export const inp = "w-full rounded-[0.9rem] border-2 border-transparent bg-white px-4 py-3 text-[1.05rem] !outline-none transition-colors focus:border-red";
export const main = "btn w-full !min-h-[3.4rem]";

export function Label({ t, children }: { t: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[0.95rem] font-bold opacity-60">{t}</span>
      {children}
    </label>
  );
}

/** Wiersz ustawień: ikona, nazwa, bieżąca wartość. */
export function Row({ icon, label, value, onClick, children, danger }: { icon: string; label: string; value?: React.ReactNode; onClick?: () => void; children?: React.ReactNode; danger?: boolean }) {
  const inner = (
    <>
      <span className={`grid h-10 w-10 flex-none place-items-center rounded-[0.8rem] ${danger ? "bg-red text-white" : "bg-ink/[0.07]"}`}><Icon n={icon} className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className={`block text-[1.08rem] font-bold ${danger ? "text-red" : ""}`}>{label}</span>
        {value && <span className="block truncate text-[0.95rem] opacity-60">{value}</span>}
      </span>
      {children ?? <Icon n="go" className="h-5 w-5 opacity-35" />}
    </>
  );
  const cls = "flex min-h-[4.1rem] w-full items-center gap-3.5 border-t border-ink/10 px-4 py-2.5 text-left first:border-0";
  return onClick ? <button type="button" onClick={onClick} className={`${cls} active:bg-ink/[0.04]`}>{inner}</button> : <div className={cls}>{inner}</div>;
}
export const Card = ({ children, className = "" }: { children: React.ReactNode; className?: string }) => <div className={`overflow-hidden rounded-[1.4rem] bg-white ${className}`}>{children}</div>;

/** Cyfra, która przeskakuje jak na liczniku, gdy przyjdą nowe dane. */
export function Num({ v, className = "" }: { v: number | string; className?: string }) {
  return (
    <span className={`inline-flex overflow-hidden tabular-nums ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={String(v)} initial={{ y: "70%", opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: "-70%", opacity: 0 }} transition={soft}>{v}</motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Przycisk, który prosi o drugie dotknięcie zamiast okna „czy na pewno". */
export function Twice({ label, sure, run, className = "" }: { label: string; sure: string; run: () => void; className?: string }) {
  const [arm, setArm] = useState(false);
  useEffect(() => {
    if (!arm) return;
    const t = setTimeout(() => setArm(false), 3500);
    return () => clearTimeout(t);
  }, [arm]);
  return (
    <button type="button" onClick={() => (arm ? (setArm(false), run()) : setArm(true))} className={`min-h-12 w-full rounded-[1rem] font-bold transition-colors duration-200 ${arm ? "bg-red text-white" : "bg-ink/[0.06] text-red"} ${className}`}>
      {arm ? sure : label}
    </button>
  );
}

/** Pobiera dane teraz i co `every` ms, dopóki ekran jest widoczny. */
export function usePoll(load: () => Promise<unknown> | void, every: number, on = true) {
  const f = useRef(load);
  useEffect(() => {
    f.current = load;
  });
  useEffect(() => {
    if (!on) return;
    void f.current();
    const t = setInterval(() => !document.hidden && void f.current(), every);
    const now = () => !document.hidden && void f.current();
    document.addEventListener("visibilitychange", now);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", now);
    };
  }, [every, on]);
  return useCallback(() => f.current(), []);
}

export const ago = (iso: string) => {
  const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (m < 1) return "ora";
  if (m < 60) return `${m} min`;
  if (m < 60 * 20) return new Date(iso).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  if (m < 60 * 24 * 6) return new Date(iso).toLocaleDateString("it-IT", { weekday: "short", hour: "2-digit", minute: "2-digit" });
  return new Date(iso).toLocaleDateString("it-IT", { day: "numeric", month: "short" });
};
export const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
/** Z odpowiedzi bota zostają tylko <b> i <i>. */
export const safe = (h: string) => h.replace(/&(?!(amp|lt|gt|quot|#\d+);)/g, "&amp;").replace(/<(?!\/?(b|i)>)/g, "&lt;").replace(/\n/g, "<br>");
