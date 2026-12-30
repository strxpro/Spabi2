"use client";

import { useEffect, useMemo, useState } from "react";
import { ALL_TEXTS } from "@/content/model";
import { euroPrice } from "@/lib/currency";
import { EMPTY_PLATE } from "@/lib/dishPhotos";
import type { Person } from "@/lib/people";
import { ingWords, picOf, type Cat, type Item } from "./Menu";
import { PersonRow } from "./People";
import { PAGES } from "./Site";
import { Card, Icon, inp, plain, Row, Sheet, useDesk } from "./ui";

/** LUPA: dania, ludzie, teksty i ustawienia w jednym polu. Czego nie znajdzie, można zlecić asystentowi. */
export default function Find({ open: on, close }: { open: boolean; close: () => void }) {
  const { api, open } = useDesk();
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [cats, setCats] = useState<Cat[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  useEffect(() => {
    if (!on) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setQ("");
    void api<{ items: Item[]; categories: Cat[] }>("/api/admin/menu").then((j) => { if (j.ok) { setItems(j.items); setCats(j.categories); } });
    void api<{ people: Person[] }>("/api/admin/people").then((j) => j.ok && setPeople(j.people));
  }, [on, api]);
  const words = plain(q).split(/\s+/).filter(Boolean);
  const hit = (s: string) => words.every((w) => plain(s).includes(w));
  const r = useMemo(() => {
    if (!words.length) return null;
    return {
      dishes: items.filter((x) => hit(`${x.name} ${ingWords(x.ing)} ${x.price ?? ""} ${cats.find((c) => c.id === x.category_id)?.title ?? ""}`)).sort((a, b) => Number(hit(b.name)) - Number(hit(a.name))).slice(0, 8),
      people: people.filter((p) => hit(`${p.name} ${p.email} ${p.phone} ${p.text} ${p.note}`)).slice(0, 6),
      pages: Object.entries(PAGES).filter(([, p]) => hit(`${p.t} ${p.words}`)),
      texts: Object.entries(ALL_TEXTS).filter(([, e]) => hit(`${e.label} ${Object.values(e.v).join(" ")}`)).slice(0, 5),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, items, cats, people]);
  const go = (to: Parameters<typeof open>[0]) => {
    close();
    open(to);
  };
  const none = r && !r.dishes.length && !r.people.length && !r.pages.length && !r.texts.length;
  return (
    <Sheet open={on} close={close} tall title="Cerca">
      <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Piatto, persona, testo, impostazione" aria-label="Cerca ovunque" className={`${inp} sticky top-0 z-10`} />
      <div className="mt-4 grid grid-cols-1 gap-4 pb-6">
        {!r && <Card>{["banner", "orari", "testi", "news", "report"].map((k) => <Row key={k} icon={PAGES[k].icon} label={PAGES[k].t} onClick={() => go({ tab: "sito", page: k })} />)}</Card>}
        {r && r.dishes.length > 0 && (
          <Card>
            {r.dishes.map((x) => (
              <button key={x.id} type="button" onClick={() => go({ tab: "menu", dish: x.id })} className="flex w-full items-center gap-3.5 border-t border-ink/10 px-4 py-2.5 text-left first:border-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={picOf(x)?.small ?? EMPTY_PLATE} alt="" className="h-11 w-11 flex-none object-contain" />
                <span className="min-w-0 flex-1"><span className="block truncate font-bold">{x.name}</span><span className="block truncate text-[0.93rem] opacity-55">{ingWords(x.ing)}</span></span>
                <span className="font-bold tabular-nums">{x.price ? euroPrice(x.price) : ""}</span>
              </button>
            ))}
          </Card>
        )}
        {r && r.people.length > 0 && <Card>{r.people.map((p) => <PersonRow key={p.key} p={p} onClick={() => go({ tab: "persone", person: p.key })} />)}</Card>}
        {r && r.pages.length + r.texts.length > 0 && (
          <Card>
            {r.pages.map(([k, p]) => <Row key={k} icon={p.icon} label={p.t} onClick={() => go({ tab: "sito", page: k })} />)}
            {r.texts.map(([k, e]) => <Row key={k} icon="text" label={e.label} value="Testo del sito" onClick={() => go({ tab: "sito", page: "testi" })} />)}
          </Card>
        )}
        {r && (
          <button type="button" onClick={() => go({ tab: "spabi", ask: q })} className="flex min-h-14 items-center gap-3 rounded-[1.2rem] bg-red px-4 text-left font-bold text-white">
            <Icon n="up" className="h-5 w-5" /> <span className="min-w-0 flex-1 truncate">{none ? "Non c’è. " : ""}Chiedi a Spabi: «{q}»</span>
          </button>
        )}
      </div>
    </Sheet>
  );
}
