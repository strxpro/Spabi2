"use client";

import { ALLERGEN_NAMES, allergenLabel, FROZEN } from "@/lib/allergens";
import { EMPTY_PLATE } from "@/lib/dishPhotos";
import { MENU_INFO } from "@/lib/menuInfo";
import { useSite } from "@/lib/MenuProvider";
import { Next } from "./bits";
import Morph from "./Morph";
import Wifi from "./Wifi";

/**
 * INFORMACJE z drukowanej karty jako cztery etykiety z wciętymi rogami i ramką, jak na włoskich opakowaniach.
 * Etykieta z » rośnie po dotknięciu w okno z pełną treścią (Morph), więc strona zostaje krótka.
 */
export default function GoodToKnow() {
  const { tx, locale, info, tel } = useSite();
  const m = MENU_INFO[locale];
  // „Nakrycie i serwis € 2,00 / osobę" → nazwa, kwota z panelu, „/ osobę"
  const [, service = m.coperto, unit = ""] = m.coperto.match(/^(.*?)\s*€\s*[\d.,]+\s*(.*)$/) ?? [];

  /** Wnętrze etykiety: tytuł na górze, obrazek wychodzi zza prawego dolnego rogu. */
  const face = (title: string, pic: React.ReactNode, narrow = "") => (
    <span className="relative flex h-full w-full flex-col justify-between gap-3 overflow-hidden p-5 text-left md:p-7">
      <span className={`big relative z-[1] block text-balance text-[clamp(1.35rem,6vw,2.1rem)] [overflow-wrap:anywhere] md:text-[1.85rem] lg:text-[2.1rem] ${narrow}`}>{title}</span>
      {pic}
      <Next className="relative !h-5 !w-6" />
    </span>
  );
  const pic = "label-pic pointer-events-none absolute -bottom-[14%] -right-[12%] w-[62%] md:w-[44%] lg:w-[52%]";

  return (
    <div className="wrap pb-[clamp(4rem,10vw,8rem)] pt-14">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3">
        <h3 className="big text-[clamp(2.1rem,9vw,3.6rem)]">{tx("menu.info")}</h3>
        <p className="max-w-[34ch]">
          {m.reservation} <a href={tel} className="whitespace-nowrap font-bold underline decoration-2 underline-offset-4 hover:text-red">{info.phone}</a>
        </p>
      </div>

      <div className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-12 md:gap-5">
        <div className="col-span-2 md:col-span-7 md:row-span-2">
          <Wifi />
        </div>

        <Morph
          className="label group min-h-[11.5rem] bg-pink text-ink md:col-span-5 md:min-h-[13rem]"
          title={m.allergensTitle}
          face={face(m.allergensTitle, <span className={`${pic} grid grid-cols-4 gap-1 !-bottom-[4%] !-right-[4%] -rotate-12 md:!w-[42%]`} aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <span key={i} className="grid aspect-square place-items-center rounded-full bg-red text-[clamp(0.6rem,2.7vw,0.95rem)] font-bold tabular-nums text-white">{i + 1}</span>)}</span>)}
        >
          <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
            {[...Array.from({ length: 14 }, (_, i) => i + 1), FROZEN].map((n) => (
              <li key={n} className="flex items-center gap-3 text-[1.05rem]">
                <span className="grid h-9 w-9 flex-none place-items-center rounded-full bg-red font-bold tabular-nums text-white">{allergenLabel(n)}</span>
                {ALLERGEN_NAMES[n][locale]}
              </li>
            ))}
          </ul>
          <p className="mt-6">{m.allergensIntro}</p>
          <p className="mt-2">{m.noteA} {m.noteB} {m.noteDisclaimer}</p>
        </Morph>

        <Morph
          className="label group min-h-[11.5rem] bg-red text-white md:col-span-5 md:min-h-[13rem]"
          title={m.tipsTitle}
          // eslint-disable-next-line @next/next/no-img-element
          face={face(m.tipsTitle, <img src="/img/tavola/slice2.webp" alt="" width={420} height={420} loading="lazy" className={`${pic} dish-shadow`} />, "lg:max-w-[62%]")}
        >
          <ul className="grid gap-4">
            {m.tips.map((t, i) => (
              <li key={i} className="grid grid-cols-[1.4rem_1fr] gap-3 leading-snug">
                <Next className="mt-1.5 !h-3 !w-4 text-red" />
                {t}
              </li>
            ))}
          </ul>
          <dl className="mt-7 grid gap-x-8 gap-y-3 border-t-2 border-ink/10 pt-6 sm:grid-cols-2">
            {m.terms.map((t) => (
              <div key={t.label}>
                <dt className="font-bold">{t.label}</dt>
                <dd className="opacity-75">{t.desc}</dd>
              </div>
            ))}
          </dl>
        </Morph>

        <Morph
          className="label group min-h-[11.5rem] bg-basil text-white md:col-span-6 md:min-h-[12rem]"
          title={m.weeklyTitle}
          face={face(
            m.weeklyTitle,
            // specjały zmieniają się co tydzień, więc na talerzu stoi znak zapytania, a nie zmyślone danie
            <span className={`${pic} grid place-items-center`} aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={EMPTY_PLATE} alt="" width={420} height={420} loading="lazy" className="dish-shadow w-full" />
              <span className="big absolute text-[clamp(2.4rem,12vw,4.4rem)] text-basil">?</span>
            </span>,
            "md:max-w-[62%] lg:max-w-[55%]"
          )}
        >
          <p className="text-[1.2rem] leading-snug">{m.weeklyText}</p>
          <a href={tel} className="btn bitten mt-6">{info.phone}</a>
        </Morph>

        <div className="label relative flex min-h-[11.5rem] flex-col justify-between overflow-hidden bg-white p-5 text-ink md:col-span-6 md:min-h-[12rem] md:p-7">
          <span className="relative z-[1] font-bold leading-tight">{service}</span>
          <span className="relative z-[1]">
            <span className="big block whitespace-nowrap text-[clamp(1.9rem,9vw,3.4rem)] tabular-nums text-red">€ {info.cover}</span>
            <span className="text-[0.95rem] opacity-75">{unit}</span>
          </span>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/tavola/napkin.webp" alt="" width={420} height={420} loading="lazy" className="pointer-events-none absolute -right-[22%] top-[30%] w-[56%] rotate-12 md:-right-[4%] md:top-[16%] md:w-[38%]" />
        </div>
      </div>
    </div>
  );
}
