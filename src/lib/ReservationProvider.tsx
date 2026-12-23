"use client";

import { smoothScrollTo } from "@/lib/smoothScroll";
import { createContext, useCallback, useContext, useMemo, useState } from "react";

/**
 * Wspólny „koszyk rezerwacji": pozycje wybrane z menu + stan otwarcia
 * rozwijanego widgetu rezerwacji. Pozwala dodawać pozycje z każdego miejsca
 * (klik przy pizzy w menu) i otwierać formularz z dowolnego przycisku.
 */

export type ResItem = { key: string; name: string; price?: string };
export type ResLine = ResItem & { qty: number };

type Ctx = {
  items: ResLine[];
  totalQty: number;
  open: boolean;
  setOpen: (b: boolean) => void;
  /** Otwiera widget i przewija do sekcji rezerwacji. */
  openReserve: () => void;
  add: (item: ResItem) => void;
  inc: (key: string) => void;
  dec: (key: string) => void;
  remove: (key: string) => void;
  clear: () => void;
  qtyOf: (key: string) => number;
};

const Ctx2 = createContext<Ctx | null>(null);

export function ReservationProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ResLine[]>([]);
  const [open, setOpen] = useState(false);

  const add = useCallback((item: ResItem) => {
    setItems((cur) => {
      const i = cur.findIndex((l) => l.key === item.key);
      if (i === -1) return [...cur, { ...item, qty: 1 }];
      const next = [...cur];
      next[i] = { ...next[i], qty: next[i].qty + 1 };
      return next;
    });
  }, []);

  const inc = useCallback((key: string) => {
    setItems((cur) => cur.map((l) => (l.key === key ? { ...l, qty: l.qty + 1 } : l)));
  }, []);

  const dec = useCallback((key: string) => {
    setItems((cur) =>
      cur.flatMap((l) => (l.key === key ? (l.qty > 1 ? [{ ...l, qty: l.qty - 1 }] : []) : [l]))
    );
  }, []);

  const remove = useCallback((key: string) => {
    setItems((cur) => cur.filter((l) => l.key !== key));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const openReserve = useCallback(() => {
    setOpen(true);
    if (typeof document !== "undefined") {
      const el = document.getElementById("rezerwacja");
      if (el) requestAnimationFrame(() => smoothScrollTo(el, { block: "center" }));
    }
  }, []);

  const totalQty = useMemo(() => items.reduce((s, l) => s + l.qty, 0), [items]);
  const qtyOf = useCallback((key: string) => items.find((l) => l.key === key)?.qty ?? 0, [items]);

  const value: Ctx = {
    items,
    totalQty,
    open,
    setOpen,
    openReserve,
    add,
    inc,
    dec,
    remove,
    clear,
    qtyOf,
  };

  return <Ctx2.Provider value={value}>{children}</Ctx2.Provider>;
}

export function useReservation() {
  const ctx = useContext(Ctx2);
  if (!ctx) throw new Error("useReservation must be used within ReservationProvider");
  return ctx;
}

/** Prosty szacowany czas: baza 15 min + 5 min za każdą sztukę (zaokrąglone do 5). */
export function estimateMinutes(totalQty: number): number {
  const raw = 15 + totalQty * 5;
  return Math.min(60, Math.round(raw / 5) * 5);
}
