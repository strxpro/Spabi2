"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { gsap, useGSAP } from "@/lib/gsap";
import { useSite } from "@/lib/MenuProvider";
import { EdgeBite, Pull, useAct } from "./bits";

/**
 * OPIS KLIENTA, cały, słowo w słowo, ale czytany po jednym akapicie.
 * Obok stoi jeden kształt, który przy każdym akapicie zmienia się w to, o czym mowa,
 * a treść siedzi w wyciętym środku: pinezka z kawałkiem pizzy, torba na kółkach ze strzałką z logo,
 * pizza z kieliszkiem, stół z krzesłami, łapa z sercem.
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

const Words = ({ text }: { text: string }) =>
  text.split(/(\s+)/).map((w, i) => (/^\s*$/.test(w) ? <Fragment key={i}>{w}</Fragment> : <span key={i} className="w">{w}</span>));

export default function Story() {
  const { tx, locale, show } = useSite();
  const act = useAct();
  const root = useRef<HTMLElement>(null);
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

  // słowa zapalają się w tempie czytania
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>(".para").forEach((p, n) => {
          gsap.fromTo(
            p.querySelectorAll(".w"),
            { opacity: 0.17 },
            { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: p, start: "top 88%", end: "bottom 66%", scrub: 0.3 } }
          );
          gsap.to({}, { scrollTrigger: { trigger: p, start: "top 72%", end: "bottom 72%", onToggle: (s) => s.isActive && setI(n) } });
        });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.utils.toArray<HTMLElement>(".para").forEach((p, n) => {
          gsap.to({}, { scrollTrigger: { trigger: p, start: "top 72%", end: "bottom 72%", onToggle: (s) => s.isActive && setI(n) } });
        });
      });
    },
    { scope: root, dependencies: [locale, paras], revertOnUpdate: true }
  );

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

  return (
    <section ref={root} id="benvenuti" data-stop className="relative bg-pink text-ink">
      <EdgeBite color="var(--color-night)" at="76%" />
      <div className="wrap pb-[18vh] pt-[clamp(7rem,22vw,13rem)]">
        <Pull size="clamp(2.9rem, 12.5vw, 8.5rem)" text={tx("story.title")} className="max-w-[11ch] text-red" to={92} />
        <div className="mt-[6vh] md:grid md:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] md:gap-[7vw]">
          <div className="sticky top-0 z-10 -mx-2 h-[36svh] bg-pink px-2 pt-[4.2rem] md:h-[100svh] md:pt-0">
            <button
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => gsap.fromTo(svg.current, { scaleX: 1.12, scaleY: 0.86 }, { scaleX: 1, scaleY: 1, duration: 0.7, ease: "elastic.out(1.1,.4)" })}
              className="block h-[calc(36svh-5.4rem)] md:flex md:h-full md:w-full md:items-center"
            >
              <svg ref={svg} viewBox="0 0 400 400" className="h-full w-auto md:h-auto md:w-full" style={{ transformOrigin: "50% 100%" }}>
                <g fill="var(--color-red)">
                  <path ref={main} d={SHAPES[0].main} />
                  {SHAPES[0].dots.map(([x, y, r], n) => (
                    <circle key={n} cx={x} cy={y} r={r} />
                  ))}
                </g>
                <g fill="var(--color-pink)">
                  <path ref={holeA} d={SHAPES[0].a} />
                  <path ref={holeB} d={SHAPES[0].b} />
                </g>
              </svg>
            </button>
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-full h-10 bg-gradient-to-b from-pink to-transparent md:hidden" />
          </div>

          <div className="md:py-[22vh]">
            {paras.map((p, n) => (
              <p
                key={n}
                className="para flex min-h-[52svh] items-center py-8 font-display text-[clamp(1.6rem,6.6vw,3rem)] font-[650] leading-[1.14] tracking-[-0.01em] [font-stretch:80%] [overflow-wrap:anywhere] md:min-h-[62vh] md:text-[clamp(1.7rem,3.6vw,3rem)]"
              >
                <span>
                  {parse(p).map((b, k) =>
                    b.act ? (
                      // <a>, nie <button>: przycisk nie łamie się między wierszami
                      <a
                        key={k}
                        role="button"
                        tabIndex={0}
                        className="key cursor-pointer"
                        onClick={(e) => act(b.act!, e.currentTarget)}
                        onKeyDown={(e) => {
                          if (e.key !== "Enter" && e.key !== " ") return;
                          e.preventDefault();
                          act(b.act!, e.currentTarget);
                        }}
                      >
                        <Words text={b.text} />
                      </a>
                    ) : (
                      <Words key={k} text={b.text} />
                    )
                  )}
                </span>
              </p>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
