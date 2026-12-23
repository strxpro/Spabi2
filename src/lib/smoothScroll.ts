import type Lenis from "lenis";

/**
 * Jedno płynne przewijanie dla całej strony.
 *
 * Natywne `scrollIntoView({ behavior: "smooth" })` ściera się z Lenisem: Lenis animuje
 * własną pozycję, więc gdy przeglądarka przewija równolegle, przy kolejnym kółku myszy
 * strona potrafi szarpnąć. Tu jedziemy przez Lenisa (ta sama krzywa co zwykłe przewijanie),
 * a natywnie tylko gdy Lenisa nie ma albo ktoś wyłączył animacje w systemie.
 */
let lenis: Lenis | null = null;

/** Wywołuje SmoothScroll przy starcie/sprzątaniu. */
export function registerLenis(instance: Lenis | null) {
  lenis = instance;
}

// ease-out „quart" — szybki start, miękkie dojechanie; to samo czucie co hamujący Lenis
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

export function smoothScrollTo(el: Element | null | undefined, { block = "start" }: { block?: "start" | "center" } = {}) {
  if (!el) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!lenis || reduce) {
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block });
    return;
  }

  // Lenis, tak jak przeglądarka, sam odejmuje `scroll-margin-top` celu i `scroll-padding-top`
  // strony (miejsce na navbar). Dla „od góry" nic nie dokładamy; do wyśrodkowania
  // oddajemy mu to z powrotem i liczymy środek ekranu.
  const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  const pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  const h = el.getBoundingClientRect().height;
  const offset =
    block === "center" && h < window.innerHeight - pad
      ? margin + pad - (window.innerHeight - h) / 2 // wyśrodkuj, jeśli się mieści
      : 0; // za wysokie na środek → od góry, pod navbarem (jak natywnie)

  const distance = Math.abs(el.getBoundingClientRect().top - margin - pad + offset);
  lenis.scrollTo(el as HTMLElement, {
    offset,
    // krótki skok = krótka animacja; długi nie ciągnie się w nieskończoność
    duration: Math.min(1.4, 0.6 + distance / 3000),
    easing: easeOutQuart,
  });
}

/**
 * Trzyma element w miejscu (albo miękko dowozi go do `to` px od góry ekranu), gdy wokół zmieniają się wysokości:
 * np. poprzednie danie się zwija, a dotknięte nie może uciec spod palca. Dotknięcie albo kółko przerywa.
 */
export function pin(el: Element, to: () => number, ms = 520) {
  const from = el.getBoundingClientRect().top;
  const t0 = performance.now();
  let off = false;
  const stop = () => { off = true; };
  window.addEventListener("touchstart", stop, { passive: true, once: true });
  window.addEventListener("wheel", stop, { passive: true, once: true });
  const f = (now: number) => {
    if (off) return;
    const t = Math.min(1, (now - t0) / ms);
    const want = from + (to() - from) * easeOutQuart(t);
    const d = el.getBoundingClientRect().top - want;
    if (Math.abs(d) > 0.5) {
      const y = window.scrollY + d;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
    }
    if (t < 1) return void requestAnimationFrame(f);
    window.removeEventListener("touchstart", stop);
    window.removeEventListener("wheel", stop);
  };
  requestAnimationFrame(f);
}
