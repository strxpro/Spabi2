"use client";

import { useEffect, useRef, useState } from "react";
import { useSite } from "@/lib/MenuProvider";
import type { Box, BoxState } from "./box3d";

const BITS = ["/img/tavola/basil.webp", "/img/tavola/tomato-cut.webp", "/img/tavola/olive.webp", "/img/tavola/mushroom.webp"];
const TOPS = { name: "/img/tavola/basil.webp", body: "/img/tavola/salami.webp", phone: "/img/tavola/olive.webp", email: "/img/tavola/chili.webp" };
const PIZZA = "/img/dish/margherita.webp";

/** Oprawa sceny 3D: ładuje się dopiero w pobliżu, a bez WebGL zostaje zwykłe zdjęcie pudełka. */
export default function PizzaBox({ state, className = "" }: { state: BoxState; className?: string }) {
  const { img } = useSite();
  const canvas = useRef<HTMLCanvasElement>(null);
  const grab = useRef<HTMLDivElement>(null);
  const box = useRef<Box | null>(null);
  const now = useRef(state);
  const [ready, setReady] = useState<"wait" | "on" | "off">("wait");
  const logo = img("logo");

  // sam program 3D (bez uruchamiania) ściąga się wcześniej, w wolnej chwili: przy kontakcie nie ma na co czekać
  useEffect(() => {
    const id = setTimeout(() => void import("./box3d").catch(() => {}), 6000);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const hand = grab.current;
    if (!el || !hand) return;
    let dead = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        import("./box3d")
          .then((m) => {
            const css = getComputedStyle(document.documentElement);
            return m.mountBox(el, {
              hand, logo, pizza: PIZZA, bits: BITS, tops: TOPS,
              reduce: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
              ink: css.getPropertyValue("--color-ink").trim() || "#21090B",
              red: css.getPropertyValue("--color-red").trim() || "#D5121E",
              font: '"Anybody Variable", "Arial Black", sans-serif',
            });
          })
          .then((b) => {
            if (dead) return b.dispose();
            box.current = b;
            b.set(now.current);
            setReady("on");
          })
          .catch(() => !dead && setReady("off"));
      },
      { rootMargin: "1600px" }
    );
    io.observe(el);
    return () => {
      dead = true;
      io.disconnect();
      box.current?.dispose();
      box.current = null;
    };
  }, [logo]);

  useEffect(() => {
    now.current = state;
    box.current?.set(state);
  }, [state]);

  return (
    <div ref={grab} className={`relative cursor-grab touch-pan-y active:cursor-grabbing ${className}`}>
      {/* płótno wystaje poza ramkę, żeby składniki mogły wylecieć poza pudełko */}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute -left-[15%] -top-[15%] z-10 h-[130%] w-[130%] max-w-none transition-opacity duration-700" style={{ opacity: ready === "on" ? 1 : 0 }} />
      {ready === "off" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/img/tavola/box.webp" alt="" width={420} height={420} className="dish-shadow absolute inset-0 m-auto h-[90%] object-contain" />
      )}
    </div>
  );
}
