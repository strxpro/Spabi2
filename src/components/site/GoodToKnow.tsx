"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ALLERGEN_NAMES, allergenLabel, FROZEN } from "@/lib/allergens";
import { MENU_INFO } from "@/lib/menuInfo";
import { useSite } from "@/lib/MenuProvider";
import { Next } from "./bits";
import Wifi from "./Wifi";

/** Informacje z drukowanej karty: Wi-Fi, alergeny, słowniczek i wskazówki, coperto. */
export default function GoodToKnow() {
  const { tx, locale, info } = useSite();
  const m = MENU_INFO[locale];
  const [open, setOpen] = useState<string | null>(null);

  const rows: { id: string; title: string; body: React.ReactNode }[] = [
    {
      id: "allergeni",
      title: m.allergensTitle,
      body: (
        <>
          <ul className="grid gap-x-10 gap-y-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {[...Array.from({ length: 14 }, (_, i) => i + 1), FROZEN].map((n) => (
              <li key={n} className="flex gap-3">
                <span className="w-6 flex-none text-right font-bold tabular-nums">{allergenLabel(n)}</span>
                {ALLERGEN_NAMES[n][locale]}
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-[70ch] opacity-80">{m.allergensIntro}</p>
          <p className="mt-2 max-w-[70ch] opacity-80">{m.noteA} {m.noteB} {m.noteDisclaimer}</p>
        </>
      ),
    },
    {
      id: "consigli",
      title: m.tipsTitle,
      body: (
        <>
          <dl className="mb-5 grid gap-x-10 gap-y-1 sm:grid-cols-2">
            {m.terms.map((t) => (
              <div key={t.label}>
                <dt className="inline font-bold">{t.label}: </dt>
                <dd className="inline">{t.desc}</dd>
              </div>
            ))}
          </dl>
          <ul className="grid max-w-[75ch] gap-2.5">
            {m.tips.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </>
      ),
    },
    { id: "settimana", title: m.weeklyTitle, body: <p className="max-w-[60ch]">{m.weeklyText}</p> },
  ];

  return (
    <div>
      <div className="wrap grid gap-x-16 pb-[clamp(6rem,14vw,10rem)] pt-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <div>
          <h3 className="big text-[clamp(2.1rem,9vw,3.6rem)]">{tx("menu.info")}</h3>
          <p className="mt-3 max-w-[32ch] pb-6">
            {m.coperto.replace(/\d+,\d{2}/, info.cover)}. {m.reservation}
          </p>
        </div>
        <div>
          <Wifi />
          {rows.map((r) => (
            <div key={r.id} className="border-t-2 border-ink/10 last:border-b-2">
              <button type="button" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full items-center justify-between gap-4 py-4 text-left text-[1.2rem] font-bold">
                {r.title}
                <Next className={`!h-4 !w-5 transition-transform duration-500 ${open === r.id ? "rotate-90 text-red" : ""}`} />
              </button>
              <AnimatePresence initial={false}>
                {open === r.id && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }} className="overflow-hidden">
                    <div className="pb-7">{r.body}</div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
