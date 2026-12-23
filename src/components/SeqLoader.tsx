"use client";

import { useEffect, useState } from "react";
import PizzaBites from "./site/PizzaBites";
import { DEFAULT_IMAGES } from "@/content/model";

/** Wskaźnik wysyłania (zamówienia, panel): pizza znika kęs po kęsie. */
export default function SeqLoader({ size = 130, className = "" }: { size?: number; className?: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setN((v) => (v >= 8 ? 0 : v + 1)), 230);
    return () => clearInterval(id);
  }, []);
  return (
    <span className={`block ${className}`} style={{ width: size, height: size }}>
      <PizzaBites src={DEFAULT_IMAGES.pizza1} n={n} className="h-full w-full" />
    </span>
  );
}
