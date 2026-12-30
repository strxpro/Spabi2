"use client";

import { motion } from "framer-motion";
import { dishPhoto, EMPTY_PLATE } from "@/lib/dishPhotos";
import { useSite } from "@/lib/MenuProvider";
import { Next } from "./bits";

/** Dzisiejsza data w Rzymie, w tym samym zapisie co data końca baneru. */
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());

/** Otwiera danie w menu: kategoria się rozwija, strona dojeżdża do talerza. */
export const showDish = (id: string) => window.dispatchEvent(new CustomEvent("spabi-dish", { detail: id }));

/**
 * NOWOŚĆ: karteczka z panelu albo z rozmowy z botem. Pojawia się u gości od razu po zapisaniu,
 * a dotknięta prowadzi do dania, o którym mówi.
 */
export default function Banner({ className = "", on = true }: { className?: string; on?: boolean }) {
  const { content, locale, menu } = useSite();
  const b = content.banner;
  const text = b?.text[locale] || b?.text.it || b?.text.en;
  if (!on || !b?.on || !text || (b.until && b.until < today())) return null;
  let photo: string | null = null;
  for (const c of menu) for (const it of c.items) if (`${c.id}/${it.name}` === b.dish) photo = dishPhoto(it, c.id)?.small ?? EMPTY_PLATE;
  return (
    <motion.button
      type="button"
      key={text}
      onClick={() => (photo ? showDish(b.dish!) : window.dispatchEvent(new CustomEvent("spabi-go", { detail: "#menu" })))}
      initial={{ opacity: 0, rotateX: -80, y: -14 }}
      animate={{ opacity: 1, rotateX: 0, y: 0 }}
      transition={{ type: "spring", stiffness: 190, damping: 17 }}
      style={{ transformOrigin: "50% 0" }}
      className={`flex items-center gap-3 rounded-[1.1rem] bg-amber py-2 pr-4 text-left font-bold leading-tight text-ink ${photo ? "pl-2" : "pl-4"} ${className}`}
    >
      {photo && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" width={52} height={52} className="h-[3.2rem] w-[3.2rem] flex-none object-contain" />
      )}
      <span className="min-w-0 flex-1 text-[1rem] [overflow-wrap:anywhere]">{text}</span>
      <Next className="!h-3.5 !w-4" />
    </motion.button>
  );
}
