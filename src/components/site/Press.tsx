"use client";

import { useEffect } from "react";

/** Dotknięty przycisk: sos rozlewa się w nim od palca. Jeden nasłuch na całą stronę, element sam się sprząta. */
export default function Press() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const down = (e: PointerEvent) => {
      const b = (e.target as Element | null)?.closest?.<HTMLElement>(".btn");
      if (!b || b.matches(":disabled")) return;
      const r = b.getBoundingClientRect();
      const s = document.createElement("span");
      s.className = "splash";
      s.style.left = `${e.clientX - r.left}px`;
      s.style.top = `${e.clientY - r.top}px`;
      s.style.setProperty("--s", `${Math.hypot(r.width, r.height) * 2.1}px`);
      s.addEventListener("animationend", () => s.remove());
      b.append(s);
    };
    window.addEventListener("pointerdown", down, { passive: true });
    return () => window.removeEventListener("pointerdown", down);
  }, []);
  return null;
}
