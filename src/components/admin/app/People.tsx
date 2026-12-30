"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import CountryFlag from "@/components/CountryFlag";
import { LOCALE_FLAG, isLocale } from "@/i18n/config";
import type { Entry, Kind, Person } from "@/lib/people";
import { ago, Card, chip, Icon, inp, plain, Sheet, soft, Toggle, Twice, useDesk, usePoll } from "./ui";

/** LUDZIE: jedna lista, jedna historia na osobę, odpowiedź w tym samym miejscu. */

const KIND: Record<Kind, string> = { chat: "Chat", message: "Messaggi", mail: "E-mail", order: "Ordini", news: "Newsletter" };
const COLOR: Record<Kind, string> = { chat: "bg-red", message: "bg-basil", mail: "bg-basil", order: "bg-amber", news: "bg-pink" };
const who = (p: Person) => p.name || p.email || p.phone || "Ospite";

export function PersonRow({ p, onClick }: { p: Person; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full items-center gap-3.5 border-t border-ink/10 px-4 py-3 text-left first:border-0 active:bg-ink/[0.04]">
      <span className="relative grid h-12 w-12 flex-none place-items-center rounded-full bg-ink/[0.07] font-display text-[1.25rem]">
        {who(p)[0].toUpperCase()}
        <span className={`absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-full ring-[3px] ring-white ${COLOR[p.kind]}`} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className={`min-w-0 flex-1 truncate text-[1.08rem] ${p.unread ? "font-extrabold" : "font-bold"}`}>{who(p)}</span>
          <span className="flex-none text-[0.88rem] opacity-50">{ago(p.at)}</span>
        </span>
        <span className="flex items-center gap-2">
          <span className={`min-w-0 flex-1 truncate text-[0.98rem] ${p.unread ? "" : "opacity-60"}`}>{p.text || KIND[p.kind]}</span>
          {p.unread > 0 && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} className="grid h-6 min-w-6 flex-none place-items-center rounded-full bg-red px-1.5 text-[0.82rem] font-bold text-white">{p.unread}</motion.span>}
        </span>
      </span>
    </button>
  );
}

const FILTERS = [["all", "Tutti"], ["new", "Da leggere"], ["chat", "Chat"], ["message", "Messaggi"], ["news", "Newsletter"], ["order", "Ordini"]] as const;

export default function People({ start, onUnread }: { start?: string; onUnread: (n: number) => void }) {
  const { api } = useDesk();
  const [list, setList] = useState<Person[] | null>(null);
  const [f, setF] = useState<(typeof FILTERS)[number][0]>("all");
  const [q, setQ] = useState("");
  const [key, setKey] = useState<string | null>(start ?? null);
  const reload = usePoll(async () => {
    const j = await api<{ people: Person[] }>("/api/admin/people");
    if (!j.ok) return;
    setList(j.people);
    onUnread(j.people.reduce((s, p) => s + p.unread, 0));
  }, 5000);
  const shown = useMemo(() => {
    const n = plain(q.trim());
    return (list ?? []).filter((p) => (f === "all" || (f === "new" ? p.unread > 0 : f === "message" ? p.kinds.includes("message") || p.kinds.includes("mail") : p.kinds.includes(f))) && (!n || plain(`${p.name} ${p.email} ${p.phone} ${p.text} ${p.note}`).includes(n)));
  }, [list, f, q]);
  const has = (k: string) => k === "all" || k === "new" || (list ?? []).some((p) => p.kinds.includes(k as Kind));

  return (
    <div>
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, e-mail, telefono" aria-label="Cerca una persona" className={inp} />
      <div className="noscroll -mx-4 my-3 flex gap-2 overflow-x-auto px-4">
        {FILTERS.filter(([k]) => has(k)).map(([k, l]) => <button key={k} type="button" aria-pressed={f === k} onClick={() => setF(k)} className={chip(f === k)}>{l}</button>)}
      </div>
      {list === null ? (
        <Card className="h-64 animate-pulse">{null}</Card>
      ) : shown.length ? (
        <Card>
          <AnimatePresence initial={false}>
            {shown.slice(0, 120).map((p) => (
              <motion.div key={p.key} layout="position" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={soft} className="overflow-hidden border-t border-ink/10 first:border-0">
                <PersonRow p={p} onClick={() => setKey(p.key)} />
              </motion.div>
            ))}
          </AnimatePresence>
        </Card>
      ) : (
        <Card className="px-6 py-12 text-center"><p className="font-display text-[1.4rem]">{q || f !== "all" ? "Nessuno qui" : "Ancora nessuno"}</p><p className="mt-1 opacity-60">{q || f !== "all" ? "Prova un altro filtro." : "Chi scrive dal sito appare qui da solo."}</p></Card>
      )}
      <PersonSheet id={key} close={() => { setKey(null); void reload(); }} />
    </div>
  );
}

function PersonSheet({ id, close }: { id: string | null; close: () => void }) {
  const { api, say } = useDesk();
  const [p, setP] = useState<Person | null>(null);
  const [lines, setLines] = useState<Entry[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const count = useRef(0);

  const load = usePoll(async () => {
    if (!id) return;
    const j = await api<{ person: Person; lines: Entry[] }>(`/api/admin/people?key=${encodeURIComponent(id)}`);
    if (!j.ok) return;
    setP(j.person);
    setLines(j.lines);
  }, 3500, Boolean(id));
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLines([]);
    setP(null);
    setMore(false);
    setNote(null);
    setText("");
    count.current = 0;
  }, [id]);
  useEffect(() => {
    if (lines.length > count.current) requestAnimationFrame(() => end.current?.scrollIntoView({ block: "end", behavior: count.current ? "smooth" : "auto" }));
    count.current = lines.length;
  }, [lines]);

  const act = async (body: Record<string, unknown>, done?: string) => {
    setBusy(true);
    const j = await api("/api/admin/people", { key: id, ...body });
    setBusy(false);
    if (!j.ok) say(String(j.error ?? "Non riuscito"), true);
    else if (done) say(done);
    if (j.ok && body.action !== "delete") await load();
    return Boolean(j.ok);
  };
  const reply = async () => {
    const t = text.trim();
    if (!t || busy) return;
    if (await act({ action: "reply", text: t })) setText("");
  };
  const canReply = p && (p.chat || p.email);

  return (
    <Sheet
      open={Boolean(id)}
      close={close}
      tall
      title={p ? (p.name || p.email?.split("@")[0] || p.phone || "Ospite") : ""}
      side={
        <>
          {p?.phone && <a href={`tel:${p.phone.replace(/[^\d+]/g, "")}`} aria-label="Chiama" className="grid h-11 w-11 place-items-center rounded-full bg-basil text-white"><Icon n="phone" className="h-5 w-5" /></a>}
          <button type="button" onClick={() => setMore(!more)} aria-expanded={more} aria-label="Altro" className={`grid h-11 w-11 place-items-center rounded-full ${more ? "bg-ink text-white" : "bg-ink/[0.07]"}`}><Icon n="dots" className="h-5 w-5" /></button>
        </>
      }
      foot={
        canReply ? (
          <form onSubmit={(e) => { e.preventDefault(); void reply(); }} className="flex items-end gap-2">
            <textarea rows={1} value={text} onChange={(e) => { setText(e.target.value); e.target.style.height = ""; e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`; }} placeholder={p.chat ? "Rispondi in italiano, traduco io" : "Rispondi per e-mail"} aria-label="Risposta" className={`${inp} max-h-36 resize-none`} />
            <button type="submit" aria-label="Invia" disabled={!text.trim() || busy} className="grid h-[3.3rem] w-[3.3rem] flex-none place-items-center rounded-[0.95rem] bg-red text-white transition-opacity disabled:opacity-35"><Icon n="up" /></button>
          </form>
        ) : undefined
      }
    >
      {p && (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pb-3 text-[0.98rem]">
            {p.lang && isLocale(p.lang) && <span className="flag block"><CountryFlag iso={LOCALE_FLAG[p.lang]} className="block h-4 w-auto" /></span>}
            {p.email && <a href={`mailto:${p.email}`} className="[overflow-wrap:anywhere]">{p.email}</a>}
            {p.phone && <span className="tabular-nums">{p.phone}</span>}
            {p.orders > 0 && <span className="font-bold">{p.orders} ordini, € {p.spent.toFixed(2).replace(".", ",")}</span>}
            {p.blocked && <span className="rounded-[0.5rem] bg-red px-2 font-bold text-white">bloccato</span>}
          </div>
          {(p.note || note !== null) && (
            <textarea defaultValue={p.note} autoFocus={note !== null} onBlur={(e) => { if (e.target.value !== p.note) void act({ action: "note", note: e.target.value }, "Nota salvata"); setNote(null); }} rows={2} placeholder="Nota per lo staff" aria-label="Nota" className="mb-3 w-full resize-none rounded-[0.9rem] bg-amber/30 px-4 py-3 outline-none" />
          )}
          <AnimatePresence initial={false}>
            {more && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={soft} className="overflow-hidden">
                <div className="grid grid-cols-1 gap-2 pb-4">
                  <button type="button" onClick={() => { setNote(""); setMore(false); }} className="min-h-12 rounded-[1rem] bg-white font-bold">Scrivi una nota</button>
                  {(p.email || p.phone) && <Twice label={p.blocked ? "Sblocca" : "Blocca"} sure="Tocca ancora per confermare" run={() => void act({ action: p.blocked ? "unblock" : "block" }, "Fatto")} />}
                  <Twice label="Cancella conversazioni e dati" sure="Tocca ancora, non si torna indietro" run={() => void act({ action: "delete" }, "Cancellato").then((ok) => ok && close())} />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          {p.chat && (
            <div className="sticky top-0 z-10 -mx-5 mb-3 bg-dough px-5 pb-1"><div className="flex items-center gap-3 rounded-[1rem] bg-white px-4 py-3">
              <span className="min-w-0 flex-1 font-bold leading-tight">{p.human ? "Rispondi tu" : "Risponde l’assistente"}</span>
              <Toggle on={!p.human} label="L’assistente risponde da solo" set={(v) => void act({ action: "human", on: !v })} />
            </div></div>
          )}
          <div className="grid grid-cols-1 gap-2 pb-2">
            <AnimatePresence initial={false}>
              {lines.map((l, i) => {
                const day = new Date(l.at).toDateString() !== (i ? new Date(lines[i - 1].at).toDateString() : "");
                return (
                  <motion.div key={l.id} layout="position" initial={{ opacity: 0, y: 16, scale: 0.94 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9, filter: "blur(4px)" }} transition={soft} className="grid grid-cols-1">
                    {day && <p className="py-2 text-center text-[0.85rem] font-bold opacity-45">{new Date(l.at).toLocaleDateString("it-IT", { weekday: "long", day: "numeric", month: "long" })}</p>}
                    {l.kind === "news" ? (
                      <p className="text-center text-[0.95rem] opacity-60">{l.text}</p>
                    ) : (
                      <div className={`w-fit max-w-[86%] whitespace-pre-line rounded-[1.15rem] px-4 py-2.5 [overflow-wrap:anywhere] ${l.who === "guest" ? "rounded-bl-[.3rem] bg-white" : l.who === "us" ? "justify-self-end rounded-br-[.3rem] bg-basil text-white" : "justify-self-end rounded-br-[.3rem] bg-ink/[0.08]"}`}>
                        {l.kind === "order" && <span className="mb-1 block font-bold">Ordine {l.sub}</span>}
                        {l.text}
                        <span className="mt-0.5 block text-[0.78rem] opacity-55">{l.who === "ai" ? "assistente, " : ""}{new Date(l.at).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
            <div ref={end} />
          </div>
        </>
      )}
    </Sheet>
  );
}
