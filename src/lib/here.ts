"use client";

import { useSyncExternalStore } from "react";

/**
 * Gdzie na stronie jest teraz gość. Jeden nasłuch dla nagłówka, przycisku w rogu i podpowiedzi czatu.
 * Przy okazji tło dokumentu bierze kolor bieżącej strefy: gdy telefon przy szybkim przewijaniu nie nadąży
 * z malowaniem, w luce widać kolor sekcji, a nie czarną dziurę.
 */
let here = "top";
let raf = 0;
let bg = "";
const subs = new Set<() => void>();
const TONE = /zone-(night|red|dough|basil)/;

function look() {
  raf = 0;
  let cur: HTMLElement | null = null;
  const line = Math.min(window.innerHeight * 0.45, 340);
  for (const e of document.querySelectorAll<HTMLElement>("[data-stop]")) if (e.getBoundingClientRect().top <= (e.id === "menu" ? 90 : line)) cur = e;
  const tone = cur?.closest(".zone")?.className.match(TONE)?.[1] ?? "night";
  // tylko przy zmianie strefy: zapis stylu w każdej klatce kosztowałby przeliczanie całej strony
  if (tone !== bg) document.documentElement.style.backgroundColor = `var(--color-${(bg = tone)})`;
  const id = cur?.id ?? "top";
  if (id === here) return;
  here = id;
  subs.forEach((f) => f());
}
const ask = () => { raf ||= requestAnimationFrame(look); };

function sub(f: () => void) {
  if (!subs.size) {
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    ask();
  }
  subs.add(f);
  return () => {
    subs.delete(f);
    if (subs.size) return;
    window.removeEventListener("scroll", ask);
    window.removeEventListener("resize", ask);
    cancelAnimationFrame(raf);
    raf = 0;
    bg = "";
    document.documentElement.style.backgroundColor = "";
  };
}

export const useHere = () => useSyncExternalStore(sub, () => here, () => "top");
