"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import CountryFlag from "@/components/CountryFlag";
import { LOCALE_FLAG, isLocale } from "@/i18n/config";
import { dishPhoto } from "@/lib/dishPhotos";
import type { MenuItem } from "@/lib/menuData";
import type { Person } from "@/lib/people";
import type { ReportCfg } from "@/lib/report";
import { PersonRow } from "./People";
import { Card, Icon, Num, Seg, soft, useDesk, usePoll } from "./ui";

type Data = {
  ok: boolean; demo: boolean; counters: boolean; locked: boolean; ordering: boolean; report: ReportCfg; days: number;
  chart: { d: string; n: number }[];
  n: Record<"views" | "chats" | "msgs" | "mails" | "calls" | "ways" | "newsOn" | "newsOff" | "orders" | "money" | "subs", number>;
  dishes: { k: string; n: number }[]; langs: { k: string; n: number }[]; devs: { k: string; n: number }[]; waiting: Person[]; unread: number;
};
const DEV: Record<string, string> = { phone: "telefono", tablet: "tablet", desk: "computer" };

export default function Today({ onUnread }: { onUnread: (n: number) => void }) {
  const { api, open } = useDesk();
  const [days, setDays] = useState(1);
  const [d, setD] = useState<Data | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  usePoll(async () => {
    const j = await api<Data>(`/api/admin/app?days=${days}`);
    if (j.ok) {
      setD(j);
      onUnread(j.unread);
    }
  }, 9000);
  const range = (v: number) => {
    setDays(v);
    setPick(null);
    void api<Data>(`/api/admin/app?days=${v}`).then((j) => j.ok && setD(j));
  };
  const max = Math.max(1, ...(d?.chart.map((c) => c.n) ?? [1]));
  const at = pick === null ? null : d?.chart[pick];
  const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("it-IT", o);
  const tiles = d
    ? ([["Chat", d.n.chats, "persone"], ["Chiamate", d.n.calls, ""], ["Indicazioni", d.n.ways, "sito"], ["Iscritti", d.n.subs, "news"], ...(d.ordering ? [["Ordini", d.n.orders, "classico"]] : [])] as [string, number, string][])
    : [];
  const total = (l: { n: number }[]) => l.reduce((s, x) => s + x.n, 0) || 1;

  return (
    <div className="grid grid-cols-1 gap-4">
      {d?.demo && <p className="rounded-[1rem] bg-amber/40 px-4 py-2.5 text-[0.95rem] font-bold">Versione demo: persone e numeri sono di esempio.</p>}
      <Seg id="days" value={days} set={range} items={[[1, "Oggi"], [7, "7 giorni"], [30, "30 giorni"]]} />

      <Card className="px-5 pb-4 pt-5">
        <div className="flex items-end justify-between gap-4">
          <p>
            <Num v={at ? at.n : (d?.n.views ?? "–")} className="big text-[3.6rem]" />
            <span className="block font-bold opacity-60">{at ? day(at.d, { weekday: "long", day: "numeric", month: "long" }) : "visite"}</span>
          </p>
          <button type="button" onClick={() => open({ tab: "sito" })} className={`flex min-h-11 items-center gap-2 rounded-[0.9rem] px-3.5 font-bold ${d?.locked ? "bg-red text-white" : "bg-basil/10 text-basil"}`}>
            <Icon n={d?.locked ? "lock" : "open"} className="h-5 w-5" /> {d?.locked ? "Sito chiuso" : "Sito aperto"}
          </button>
        </div>
        <div className="mt-4 flex h-28 items-end gap-[3px]" onMouseLeave={() => setPick(null)}>
          {(d?.chart ?? Array.from({ length: 7 }, (_, i) => ({ d: String(i), n: 0 }))).map((c, i, all) => (
            <button key={c.d} type="button" aria-label={`${c.d}: ${c.n}`} onMouseEnter={() => setPick(i)} onClick={() => setPick(pick === i ? null : i)} className="group flex h-full flex-1 flex-col justify-end gap-1.5">
              <motion.span initial={false} animate={{ height: `${Math.max(3, (c.n / max) * 100)}%` }} transition={{ ...soft, delay: i * 0.012 }} className={`block w-full rounded-t-[0.35rem] rounded-b-[0.1rem] transition-colors ${pick === i || (pick === null && i === all.length - 1) ? "bg-red" : "bg-pink"}`} />
              {all.length <= 7 && d && <span className="text-center text-[0.8rem] font-bold opacity-50">{day(c.d, { weekday: "narrow" })}</span>}
            </button>
          ))}
        </div>
        {d && !d.counters && <p className="mt-3 text-[0.95rem] opacity-70">I numeri partono dopo l’aggiornamento del database (0018_spabi2.sql).</p>}
      </Card>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {tiles.map(([l, n, to]) => (
          <button key={l} type="button" onClick={() => (to === "persone" ? open({ tab: "persone" }) : to === "news" ? open({ tab: "sito", page: "news" }) : to === "classico" ? location.assign("/admin/classico") : undefined)} className="rounded-[1.4rem] bg-white px-4 py-3.5 text-left">
            <Num v={n} className="big text-[2rem]" />
            <span className="block font-bold opacity-60">{l}</span>
          </button>
        ))}
      </div>

      {d && d.waiting.length > 0 && (
        <section>
          <h2 className="font-display mb-2 px-1 text-[1.35rem]">Da rispondere</h2>
          <Card>{d.waiting.map((p) => <PersonRow key={p.key} p={p} onClick={() => open({ tab: "persone", person: p.key })} />)}</Card>
        </section>
      )}

      {d && d.dishes.length > 0 && (
        <section>
          <h2 className="font-display mb-2 px-1 text-[1.35rem]">I più guardati</h2>
          <Card className="py-2">
            {d.dishes.map((x, i) => {
              const f = dishPhoto({ name: x.k } as MenuItem, "");
              return (
                <div key={x.k} className="flex items-center gap-3 px-4 py-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {f ? <img src={f.small} alt="" className="h-11 w-11 object-contain" /> : <span className="h-11 w-11 rounded-full bg-ink/[0.06]" />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{x.k}</span>
                    <motion.span initial={{ width: 0 }} animate={{ width: `${(x.n / d.dishes[0].n) * 100}%` }} transition={{ ...soft, delay: 0.05 * i }} className="mt-1 block h-1.5 rounded-full bg-red" />
                  </span>
                  <span className="font-bold tabular-nums">{x.n}</span>
                </div>
              );
            })}
          </Card>
        </section>
      )}

      {d && d.langs.length > 0 && (
        <Card className="flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4">
          {d.langs.filter((l) => isLocale(l.k)).map((l) => (
            <span key={l.k} className="flex items-center gap-2 font-bold tabular-nums">
              <span className="flag block"><CountryFlag iso={LOCALE_FLAG[l.k as keyof typeof LOCALE_FLAG]} className="block h-4 w-auto" /></span>
              {Math.round((l.n / total(d.langs)) * 100)}%
            </span>
          ))}
          <span className="basis-full text-[0.98rem] opacity-60">{d.devs.map((x) => `${DEV[x.k] ?? x.k} ${Math.round((x.n / total(d.devs)) * 100)}%`).join(", ")}</span>
        </Card>
      )}
    </div>
  );
}
