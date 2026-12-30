"use client";

import { useEffect, useRef } from "react";
import { useSite } from "@/lib/MenuProvider";
import type { SectionId } from "@/content/model";
import Toss from "./Toss";

/**
 * PRZEPŁYW: tło całej strony to jedna podróż bez ostrych krawędzi.
 * nocne niebo → żar pieca → sos pomidorowy → ciasto → bazylia → ciasto → znowu noc.
 * Każda strefa ma swoją fakturę (gwiazdy, mąka, ciasto), a między strefami leży `Blend`,
 * który sam dobiera kolory pośrednie. Dzięki temu po ukryciu sekcji w panelu przejście nadal pasuje.
 */

type Tone = "night" | "red" | "dough" | "basil";

const N = "var(--color-night)";
const R = "var(--color-red)";
const P = "var(--color-pink)";
const B = "var(--color-basil)";
const D = "var(--color-dough)";
const mix = (a: string, pct: number, b: string) => `color-mix(in oklab, ${a} ${pct}%, ${b})`;

/** Rampa żaru: od nieba do ciasta. Bazylia łączy się z ciastem przez szałwię, z nocą przez ciemną zieleń. */
const HEAT = [N, mix(R, 9, N), mix(R, 24, N), mix(R, 46, N), mix(R, 74, N), R, mix(R, 74, P), mix(R, 42, P), P, mix(P, 55, D), mix(P, 20, D), D];
const AT: Record<Exclude<Tone, "basil">, number> = { night: 0, red: 5, dough: 11 };
const LEAF: Record<Exclude<Tone, "basil">, string[]> = {
  night: [N, mix(B, 18, N), mix(B, 52, N), mix(B, 82, N), B],
  red: [R, mix(R, 60, N), mix(R, 26, N), mix(B, 30, N), mix(B, 68, N), B],
  dough: [D, mix(B, 7, D), mix(B, 22, D), mix(B, 46, D), mix(B, 74, D), B],
};

function path(a: Tone, b: Tone): string[] {
  if (a === b) return [];
  if (b === "basil") return LEAF[a as Exclude<Tone, "basil">];
  if (a === "basil") return [...LEAF[b]].reverse();
  const [i, j] = [AT[a], AT[b]];
  return i < j ? HEAT.slice(i, j + 1) : HEAT.slice(j, i + 1).reverse();
}

function Zone({ from, tone, to, children }: { from?: Tone; tone: Tone; to?: Tone; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  // strefa poza ekranem zatrzymuje swoje animacje: bateria i płynność zostają dla tego, co widać
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        for (const a of el.getAnimations({ subtree: true })) {
          // tylko ruchy bez końca (para, składniki, lampy); jednorazowe mają się po prostu dokończyć
          if (!("animationName" in a) || a.effect?.getTiming().iterations !== Infinity) continue;
          if (e.isIntersecting) a.play();
          else a.pause();
        }
      },
      { rootMargin: "120px 0px" }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const steps = from ? path(from, tone) : [];
  const h = steps.length ? `clamp(${steps.length * 1.4}rem, ${steps.length * 4.6}svh, ${steps.length * 2.5}rem)` : "0px";
  // ostatnia ćwiartka przejścia robi się przezroczysta i wyłania się faktura nowej strefy
  const stops = steps.map((c, i) => `${c} ${Math.round((i / (steps.length - 1)) * 78)}%`);
  return (
    // -1px tu i w przejściu: przy ułamkach pikseli między strefami nie prześwituje kreska
    <div ref={root} className={`zone zone-${tone} ${from ? "-mt-px" : ""}`}>
      {steps.length > 0 && (
        <div aria-hidden="true" className="absolute inset-x-0 -top-px" style={{ height: h }}>
          <div className="absolute inset-0" style={{ background: `linear-gradient(${stops.join(",")}, transparent)` }} />
          <div className="dust absolute inset-0" />
          <Toss tone={tone} />
        </div>
      )}
      {to && to !== tone && (
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-24" style={{ background: `linear-gradient(transparent, var(--tone))` }} />
      )}
      <div className="relative" style={{ paddingTop: h }}>{children}</div>
    </div>
  );
}

export default function Flow(p: Record<Exclude<SectionId, "photos" | "chat" | "tips" | "cta"> | "top" | "order" | "footer", React.ReactNode>) {
  const { show, orderingEnabled } = useSite();
  const all: { id: string; tone: Tone; on: boolean; el: React.ReactNode }[] = [
    { id: "top", tone: "night", on: true, el: p.top },
    { id: "story", tone: "red", on: show("story"), el: p.story },
    { id: "menu", tone: "dough", on: show("menu"), el: p.menu },
    { id: "order", tone: "dough", on: orderingEnabled, el: p.order },
    { id: "hunger", tone: "basil", on: show("hunger"), el: p.hunger },
    { id: "contact", tone: "dough", on: show("contact"), el: p.contact },
    { id: "where", tone: "night", on: show("where"), el: p.where },
    { id: "news", tone: "night", on: show("news"), el: p.news },
  ];
  const on = all.filter((x) => x.on);
  const last = on[on.length - 1].tone;
  return (
    <>
      <main>
        {on.map((x, i) => (
          <Zone key={x.id} from={on[i - 1]?.tone} tone={x.tone} to={on[i + 1]?.tone ?? "night"}>
            {x.el}
          </Zone>
        ))}
      </main>
      <Zone from={last} tone="night">{p.footer}</Zone>
    </>
  );
}
