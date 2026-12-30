"use client";

import { useEffect, useState } from "react";
import { PIZZA_BITES } from "@/lib/bite";
import { useSite } from "@/lib/MenuProvider";
import BitePizza from "./BitePizza";

/**
 * KSIĘŻYC nad lokalem. Wschodzi zza dachu, a gdy już wisi, ktoś odgryza mu kawałek: to pizza.
 * Kto w niego stuknie, gryzie dalej; po ostatnim kęsie wschodzi nowy. Przy zgaszonych światłach świeci mocniej.
 */
// najpierw kęsy, które widać nad dachem
const BITES = [0, 3, 6, 7, 1, 5, 2, 4].map((i) => PIZZA_BITES[i]);
const DUST = ["#fff4dc", "#e6c391", "#b98a58", "#fff4dc"];
const LAST = 4;

export default function Moon({ up, bright }: { up: boolean; bright: boolean }) {
  const { tx } = useSite();
  const [eaten, setEaten] = useState(0);
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (!up) return;
    const id = setTimeout(() => setEaten((n) => n || 1), 3300);
    return () => clearTimeout(id);
  }, [up]);

  const bite = () => {
    navigator.vibrate?.(12);
    if (eaten < LAST) return setEaten(eaten + 1);
    setTurn((t) => t + 1);
    setEaten(1);
  };

  const place = "absolute bottom-[calc(var(--rail)+var(--hb)*.9-var(--moon)*.42)] left-[7vw] h-[var(--moon)] w-[var(--moon)] md:left-[9vw] lg:bottom-[calc(var(--rail)+var(--hb)*.84-var(--moon)*.42)] lg:left-[3.2vw]";
  return (
    <>
      <div className={`hero-moon pointer-events-none z-0 ${place}`} aria-hidden="true">
        {/* wschód: sam transform, więc idzie gładko także wtedy, gdy strona jeszcze pracuje */}
        <div className="absolute inset-0 transition-[transform,opacity] duration-[3200ms] ease-[cubic-bezier(.2,.75,.2,1)] motion-reduce:duration-0" style={{ transform: up ? "none" : "translateY(75%)", opacity: up ? 1 : 0 }}>
          <span className="absolute -inset-[95%] rounded-full transition-opacity duration-[1200ms] [background:radial-gradient(closest-side,rgb(255_232_196/.3)_22%,rgb(255_222_178/.13)_42%,rgb(255_214_170/.04)_68%,transparent)]" style={{ opacity: bright ? 1 : 0.55 }} />
          {up && <BitePizza src="/img/moon.webp" eaten={eaten} turn={turn} bites={BITES} crumbs={DUST} />}
        </div>
      </div>
      <button type="button" onClick={bite} aria-label={tx("footer.bite")} tabIndex={up ? 0 : -1} className={`z-[11] touch-manipulation rounded-t-full [-webkit-tap-highlight-color:transparent] [clip-path:inset(0_0_42%_0)] ${place}`} />
    </>
  );
}
