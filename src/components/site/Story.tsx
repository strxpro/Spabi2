"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/lib/MenuProvider";
import { Next, Pull, useAct } from "./bits";

/**
 * OPIS KLIENTA, cały, słowo w słowo, ale na jednym ekranie: zaraz pod nim zaczyna się menu.
 * Pięć krótkich akapitów przewija się w bok (palcem, strzałkami albo kreskami),
 * a jeden kształt zamienia się w to, o czym mowa: pinezka, torba, kieliszek, stół, łapa.
 * Podkreślone słowa są przyciskami: prowadzą do mapy, telefonu, kategorii w menu.
 */

type Shape = { main: string; a: string; b: string; dots: [number, number, number][] };
const NIL = "M200 200 L201 200 L201 201 L200 201 Z";
const SHAPES: Shape[] = [
  {
    main: "M200 24 C126 24 68 82 68 156 C68 252 200 378 200 378 C200 378 332 252 332 156 C332 82 274 24 200 24 Z",
    a: "M138 112 Q200 78 262 112 L208 222 Q200 236 192 222 Z",
    b: NIL,
    dots: [[200, 156, 0], [200, 156, 0], [200, 156, 0], [200, 156, 0]],
  },
  {
    main: "M84 116 L122 116 C122 18 278 18 278 116 L316 116 Q330 116 332 130 L346 300 Q348 318 330 318 L70 318 Q52 318 54 300 L68 130 Q70 116 84 116 Z",
    a: "M136 166 L194 166 L252 217 L194 268 L136 268 L194 217 Z",
    b: "M152 116 C152 58 248 58 248 116 Z",
    dots: [[120, 352, 26], [280, 352, 26], [120, 352, 0], [280, 352, 0]],
  },
  {
    main: "M200 26 C296 26 374 104 374 200 C374 296 296 374 200 374 C104 374 26 296 26 200 C26 104 104 26 200 26 Z",
    a: "M136 88 L264 88 Q274 172 240 206 Q226 220 211 224 L211 288 L252 304 Q256 314 246 314 L154 314 Q144 314 148 304 L189 288 L189 224 Q174 220 160 206 Q126 172 136 88 Z",
    b: NIL,
    dots: [[200, 200, 0], [200, 200, 0], [200, 200, 0], [200, 200, 0]],
  },
  {
    main: "M200 92 C260 92 308 140 308 200 C308 260 260 308 200 308 C140 308 92 260 92 200 C92 140 140 92 200 92 Z",
    a: "M200 200 L252 100 Q312 130 316 192 Z",
    b: NIL,
    dots: [[200, 42, 36], [358, 200, 36], [200, 358, 36], [42, 200, 36]],
  },
  {
    main: "M200 186 C252 186 322 262 322 314 C322 356 284 370 250 359 C220 350 180 350 150 359 C116 370 78 356 78 314 C78 262 148 186 200 186 Z",
    a: "M200 330 C166 304 157 289 157 274 C157 256 186 247 200 271 C214 247 243 256 243 274 C243 289 234 304 200 330 Z",
    b: NIL,
    dots: [[84, 172, 37], [154, 96, 42], [246, 96, 42], [316, 172, 37]],
  },
];

type Bit = { text: string; act?: string };
const parse = (s: string): Bit[] => {
  const out: Bit[] = [];
  let last = 0;
  for (const m of s.matchAll(/\[\[([^|\]]+)\|([^\]]+)\]\]/g)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) });
    out.push({ text: m[2], act: m[1].trim() });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last) });
  return out;
};


export default function Story() {
  const { tx, show } = useSite();
  const act = useAct();
  const root = useRef<HTMLElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const main = useRef<SVGPathElement>(null);
  const holeA = useRef<SVGPathElement>(null);
  const holeB = useRef<SVGPathElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const [i, setI] = useState(0);
  const first = useRef(true);
  const paras = useMemo(
    () => (["story.p1", "story.p2", "story.p3", "story.p4", "story.p5"] as const).map((k) => tx(k)).filter((s) => s.trim()),
    [tx]
  );

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // łyżka rozprowadza sos: spirala obraca się razem z przewijaniem
        gsap.fromTo(".sugo", { rotate: -26, scale: 0.86 }, { rotate: 16, scale: 1.06, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "bottom top", scrub: 0.6 } });
        // raz, przy pierwszym wejściu: pasek lekko się wychyla i widać, że dalej jest więcej
        gsap
          .timeline({ scrollTrigger: { trigger: rail.current, start: "top 78%", once: true }, delay: 0.5 })
          .to(".track", { x: -44, duration: 0.42, ease: "power2.out" })
          .to(".track", { x: 0, duration: 0.7, ease: "elastic.out(1,.55)" });
      });
    },
    { scope: root }
  );

  const cards = () => [...(rail.current?.querySelectorAll<HTMLElement>(".para") ?? [])];
  const to = (n: number) => {
    const c = cards();
    const el = c[Math.min(c.length - 1, Math.max(0, n))];
    if (el && rail.current) rail.current.scrollTo({ left: el.offsetLeft - c[0].offsetLeft, behavior: "smooth" });
  };
  const sync = () => {
    const el = rail.current;
    const c = cards();
    if (!el || c.length < 2) return;
    const step = c[1].offsetLeft - c[0].offsetLeft;
    const end = el.scrollLeft >= el.scrollWidth - el.clientWidth - 4;
    setI(end ? c.length - 1 : Math.min(c.length - 1, Math.round(el.scrollLeft / step)));
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const s = SHAPES[i % SHAPES.length];
    const ease = "back.out(1.5)";
    gsap.to(main.current, { morphSVG: { shape: s.main, shapeIndex: "auto" }, duration: 0.65, ease, overwrite: true });
    gsap.to(holeA.current, { morphSVG: { shape: s.a, shapeIndex: "auto" }, duration: 0.65, ease, delay: 0.05, overwrite: true });
    gsap.to(holeB.current, { morphSVG: { shape: s.b, shapeIndex: "auto" }, duration: 0.4, overwrite: true });
    svg.current?.querySelectorAll("circle").forEach((c, n) => {
      const [cx, cy, r] = s.dots[n];
      gsap.to(c, { attr: { cx, cy, r }, duration: 0.55, ease: r ? "back.out(2)" : "power3.out", delay: 0.06 * n, overwrite: true });
    });
  }, [i]);

  if (!show("story")) return null;

  const arrow = "bitten grid h-12 w-12 place-items-center rounded-[0.9rem] bg-white text-red transition-opacity disabled:opacity-35";
  const arrows = (cls: string) => (
    <span className={`flex gap-2 ${cls}`}>
      <button type="button" className={arrow} aria-label={tx("nav.prev")} disabled={i === 0} onClick={() => to(i - 1)}><Next className="rotate-180" /></button>
      <button type="button" className={arrow} aria-label={tx("nav.next")} disabled={i === paras.length - 1} onClick={() => to(i + 1)}><Next /></button>
    </span>
  );

  return (
    <section ref={root} id="benvenuti" data-stop className="relative scroll-mt-14 md:scroll-mt-20 overflow-clip text-white">
      <div aria-hidden="true" className="sugo absolute -right-[46vw] top-[1rem] aspect-square w-[125vw] md:-right-[9vw] md:top-1/2 md:-mt-[27vw] md:w-[54vw]" />
      <div className="wrap relative pb-[clamp(2rem,5vw,4rem)] pt-[clamp(1.5rem,4vw,4rem)] md:grid md:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] md:items-center md:gap-x-[7vw]">
        <Pull size="clamp(2.6rem, 7.2vw + 1.2rem, 6.6rem)" text={tx("story.title")} className="max-w-[10ch] md:col-start-1" to={92} />

        <div className="mt-6 flex items-end justify-between gap-4 md:col-start-2 md:row-span-2 md:row-start-1 md:mt-0 md:justify-center">
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => {
              gsap.fromTo(svg.current, { scaleX: 1.12, scaleY: 0.86 }, { scaleX: 1, scaleY: 1, duration: 0.7, ease: "elastic.out(1.1,.4)" });
              to(i === paras.length - 1 ? 0 : i + 1);
            }}
            className="block w-[9.5rem] md:w-[min(26vw,21rem)]"
          >
            <svg ref={svg} viewBox="0 0 400 400" className="w-full drop-shadow-[0_10px_18px_rgb(80_0_6/0.4)]" style={{ transformOrigin: "50% 100%" }}>
              <g fill="var(--color-pink)">
                <path ref={main} d={SHAPES[0].main} />
                {SHAPES[0].dots.map(([x, y, r], n) => (
                  <circle key={n} cx={x} cy={y} r={r} />
                ))}
              </g>
              <g fill="var(--color-red)">
                <path ref={holeA} d={SHAPES[0].a} />
                <path ref={holeB} d={SHAPES[0].b} />
              </g>
            </svg>
          </button>
          {arrows("md:hidden")}
        </div>

        <div className="md:col-start-1 md:mt-8">
          <div
            ref={rail}
            onScroll={sync}
            className="noscroll -mx-[clamp(1.25rem,5vw,4rem)] mt-6 snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-px-[clamp(1.25rem,5vw,4rem)] px-[clamp(1.25rem,5vw,4rem)] md:mx-0 md:mt-0 md:scroll-px-0 md:px-0"
          >
            <div className="track flex w-max max-w-none md:w-full">
              {paras.map((p, n) => (
                <p
                  key={n}
                  data-on={n === i}
                  className="para w-[80vw] flex-none snap-start pr-7 font-display text-[clamp(1.4rem,5.9vw,2.1rem)] font-[620] leading-[1.18] tracking-[-0.005em] opacity-35 transition-opacity duration-500 [--key-hover:var(--color-red)] [--key:var(--color-pink)] [font-stretch:82%] [overflow-wrap:anywhere] data-[on=true]:opacity-100 last:w-[calc(100vw-2*clamp(1.25rem,5vw,4rem))] md:w-full md:pr-10 md:last:w-full md:text-[clamp(1.5rem,2.5vw,2.35rem)]"
                >
                  {parse(p).map((b, k) =>
                    b.act ? (
                      // <a>, nie <button>: przycisk nie łamie się między wierszami
                      <a
                        key={k}
                        role="button"
                        tabIndex={0}
                        className="key cursor-pointer"
                        onFocus={() => to(n)}
                        onClick={(e) => (n === i ? act(b.act!, e.currentTarget) : to(n))}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter" && e.key !== " ") return;
                          e.preventDefault();
                          act(b.act!, e.currentTarget);
                        }}
                      >
                        {b.text}
                      </a>
                    ) : (
                      <Fragment key={k}>{b.text}</Fragment>
                    )
                  )}
                </p>
              ))}
            </div>
          </div>
          <div className="mt-6 flex items-center gap-6 md:mt-9">
            {arrows("hidden md:flex")}
            {/* tyle kresek, ile akapitów: widać, gdzie jesteś i ile zostało */}
            <div className="flex max-w-md flex-1 gap-1.5">
              {paras.map((_, n) => (
                <button key={n} type="button" aria-label={`${n + 1} / ${paras.length}`} aria-current={n === i ? "true" : undefined} onClick={() => to(n)} className="grid h-8 flex-1 place-items-center">
                  <span className="relative block h-1 w-full overflow-hidden rounded-full bg-white/30">
                    <span className="absolute inset-0 origin-left bg-white transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]" style={{ transform: `scaleX(${n <= i ? 1 : 0})` }} />
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
