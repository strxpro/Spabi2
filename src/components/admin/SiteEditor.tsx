"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ALL_TEXTS, COLOR_KEYS, DEFAULT_BUTTONS, DEFAULT_COLORS, DEFAULT_HOURS, DEFAULT_IMAGES, DEFAULT_INFO, SECTIONS, textOf,
  type ButtonAction, type ColorKey, type ImageKey, type Info, type Range, type SectionId, type SiteButton, type SiteContent,
} from "@/content/model";
import { GROUPS } from "@/content/registry";
import { LOCALES, LOCALE_META, type Locale } from "@/i18n/config";
import VoiceDesk from "./VoiceDesk";

/**
 * SCHEDA „SITO": ogni testo, foto, orario, colore e pulsante della pagina.
 * Si scrive in italiano, le altre cinque lingue si traducono da sole (e si possono correggere).
 * Ogni salvataggio è subito visibile sul sito. „Annulla l'ultima modifica" torna indietro di un passo.
 */

export type Api = (path: string, init?: RequestInit) => Promise<{ status: number; json: Record<string, unknown> }>;
export type Save = (patch: Record<string, unknown>, done?: string) => Promise<boolean>;

const PAGES = [
  { id: "voce", label: "Voce" },
  { id: "accesso", label: "Aperto o chiuso" },
  { id: "testi", label: "Testi" },
  { id: "pulsanti", label: "Pulsanti" },
  { id: "orari", label: "Orari" },
  { id: "dati", label: "Contatti" },
  { id: "foto", label: "Foto" },
  { id: "colori", label: "Colori" },
] as const;
type Page = (typeof PAGES)[number]["id"];

const box = "rounded-[1.4rem] bg-white p-5";
const input = "w-full rounded-[0.8rem] border-2 border-ink/15 bg-white px-3.5 py-2.5 text-base outline-none focus:border-red";
const small = "rounded-[0.7rem] px-3.5 py-2 text-sm font-bold";

export default function SiteEditor({ api, secret }: { api: Api; secret: string }) {
  const [page, setPage] = useState<Page>("voce");
  const [c, setC] = useState<SiteContent | null>(null);
  const [flags, setFlags] = useState<Record<string, unknown>>({});
  const [msg, setMsg] = useState<{ t: string; bad?: boolean } | null>(null);

  const load = useCallback(async () => {
    const [a, b] = await Promise.all([api("/api/admin/content"), api("/api/admin/settings")]);
    if (a.json.ok) setC(a.json.content as SiteContent);
    else setMsg({ t: "Non riesco a leggere i contenuti dal database.", bad: true });
    if (b.json.ok) setFlags(b.json.settings as Record<string, unknown>);
  }, [api]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => void load(), [load]);

  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(null), msg.bad ? 7000 : 2600);
    return () => clearTimeout(id);
  }, [msg]);

  const post = async (body: unknown, done: string) => {
    const r = await api("/api/admin/content", { method: "POST", body: JSON.stringify(body) });
    if (r.json.ok) {
      setC(r.json.content as SiteContent);
      setMsg({ t: done });
      return true;
    }
    setMsg({ t: `Non salvato: ${String(r.json.error ?? r.status)}`, bad: true });
    return false;
  };
  const save: Save = (patch, done = "Salvato, è già sul sito") => post({ patch }, done);
  const setFlag = async (key: string, value: boolean) => {
    const r = await api("/api/admin/settings", { method: "POST", body: JSON.stringify({ key, value }) });
    if (r.json.ok) {
      setFlags((f) => ({ ...f, [key]: value }));
      setMsg({ t: "Fatto" });
    } else setMsg({ t: "Non salvato, riprova", bad: true });
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-3xl">Sito</h2>
        <div className="flex gap-2">
          <a href="/" target="_blank" className={`${small} bg-ink text-white`}>Apri il sito</a>
          <button type="button" onClick={() => void post({ undo: true }, "Tornato alla versione di prima")} className={`${small} bg-ink/10`}>Annulla l&apos;ultima modifica</button>
        </div>
      </div>
      <div className="noscroll -mx-4 mb-5 flex gap-1.5 overflow-x-auto px-4">
        {PAGES.map((p) => (
          <button key={p.id} type="button" onClick={() => setPage(p.id)} aria-pressed={page === p.id} className={`min-h-11 flex-none rounded-[0.8rem] px-4 font-bold transition-colors ${page === p.id ? "bg-red text-white" : "bg-white hover:text-red"}`}>
            {p.label}
          </button>
        ))}
      </div>

      {page === "voce" ? (
        <VoiceDesk secret={secret} onChanged={load} />
      ) : !c ? (
        <div className={`${box} h-40 animate-pulse`} />
      ) : page === "accesso" ? (
        <Access c={c} save={save} flags={flags} setFlag={setFlag} />
      ) : page === "testi" ? (
        <Texts c={c} save={save} api={api} />
      ) : page === "pulsanti" ? (
        <Buttons c={c} save={save} api={api} />
      ) : page === "orari" ? (
        <Hours c={c} save={save} />
      ) : page === "dati" ? (
        <Data c={c} save={save} />
      ) : page === "foto" ? (
        <Photos c={c} save={save} secret={secret} say={(t) => setMsg({ t, bad: true })} />
      ) : (
        <Colors c={c} save={save} />
      )}

      <div role="status" aria-live="polite" className={`pointer-events-none fixed inset-x-0 bottom-28 z-[60] mx-auto w-fit max-w-[90vw] rounded-[0.9rem] px-5 py-3 font-bold text-white transition-all duration-300 ${msg ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"} ${msg?.bad ? "bg-red" : "bg-basil"}`}>
        {msg?.t ?? ""}
      </div>
    </section>
  );
}

export function Switch({ on, label, hint, set }: { on: boolean; label: string; hint: string; set: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => set(!on)} className="flex w-full items-center gap-4 border-t border-ink/10 py-4 text-left first:border-0">
      <span className="min-w-0 flex-1">
        <span className="block font-bold">{label}</span>
        <span className="block text-[0.95rem] opacity-70">{hint}</span>
      </span>
      <span className={`relative h-8 w-14 flex-none rounded-full transition-colors ${on ? "bg-basil" : "bg-ink/25"}`}>
        <span className={`absolute top-1 h-6 w-6 rounded-full bg-white transition-transform duration-300 ${on ? "translate-x-7" : "translate-x-1"}`} />
      </span>
    </button>
  );
}

export const SECTION_LABEL: Record<SectionId, [string, string]> = {
  story: ["Benvenuti", "La descrizione del locale"],
  photos: ["Foto dei piatti", "Foto indicative create al computer. Le foto vere che carichi tu si vedono sempre"],
  hunger: ["Quanta fame hai?", "Propone cosa ordinare dal menù"],
  menu: ["Menù", "Tutte le categorie e i prezzi"],
  where: ["Dove siamo", "Foto dell'ingresso, mappa, orari"],
  contact: ["Contatti", "Modulo messaggi"],
  news: ["Newsletter", "Iscrizione con scelta degli argomenti"],
  chat: ["Assistente AI", "La chat in basso a destra"],
  tips: ["Nuvolette", "L'assistente propone aiuto da solo"],
  cta: ["Pulsante in basso", "Cambia con la sezione"],
};

export function Access({ c, save, flags, setFlag }: { c: SiteContent; save: Save; flags: Record<string, unknown>; setFlag: (k: string, v: boolean) => void }) {
  const locked = flags.construction_gate === true;
  return (
    <div className="grid gap-4">
      <div className={`${box} ${locked ? "!bg-red text-white" : ""}`}>
        <p className="font-display text-2xl">{locked ? "Il sito è chiuso" : "Il sito è aperto a tutti"}</p>
        <p className="mt-1.5 max-w-[50ch]">
          {locked ? "Chi entra vede solo la pagina di attesa e deve scrivere la password del pannello." : "Se lo blocchi, i visitatori vedono la pagina di attesa con telefono e indirizzo."}
        </p>
        <button type="button" onClick={() => setFlag("construction_gate", !locked)} className={`btn mt-4 ${locked ? "!bg-white !text-red" : ""}`}>
          {locked ? "Apri il sito a tutti" : "Blocca il sito"}
        </button>
      </div>
      <div className={box}>
        <Switch on={flags.ordering_enabled === true} label="Ordini online" hint="Carrello e modulo per ritirare. Spento: il tasto «da asporto» chiama il locale." set={(v) => setFlag("ordering_enabled", v)} />
        <Switch on={flags.reports_enabled !== false} label="Report serale su Telegram" hint="Riepilogo del giorno, ogni sera" set={(v) => setFlag("reports_enabled", v)} />
        <Switch on={flags.notifications_enabled !== false} label="Notifiche del bot" hint="Avvisi su Telegram" set={(v) => setFlag("notifications_enabled", v)} />
      </div>
      <div className={box}>
        <p className="font-display mb-1 text-xl">Sezioni della pagina</p>
        {SECTIONS.map((s) => (
          <Switch key={s} on={c.sections?.[s] !== false} label={SECTION_LABEL[s][0]} hint={SECTION_LABEL[s][1]} set={(v) => void save({ sections: { [s]: v ? null : false } })} />
        ))}
      </div>
    </div>
  );
}

export function Texts({ c, save, api }: { c: SiteContent; save: Save; api: Api }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>("story");
  const list = useMemo(() => {
    const n = q.trim().toLowerCase();
    return Object.entries(ALL_TEXTS).filter(([k, e]) => !n || `${k} ${e.label} ${LOCALES.map((l) => textOf(c, k, l)).join(" ")}`.toLowerCase().includes(n));
  }, [q, c]);
  return (
    <div className="grid gap-3">
      <input className={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cerca una parola che vedi sul sito" aria-label="Cerca nei testi" />
      {(Object.keys(GROUPS) as (keyof typeof GROUPS)[]).map((g) => {
        const rows = list.filter(([, e]) => e.group === g);
        if (!rows.length) return null;
        const on = Boolean(q.trim()) || open === g;
        return (
          <div key={g} className={box}>
            <button type="button" aria-expanded={on} onClick={() => setOpen(open === g ? null : g)} className="flex w-full items-baseline justify-between text-left">
              <span className="font-display text-xl">{GROUPS[g]}</span>
              <span className="text-sm opacity-60">{rows.length} testi</span>
            </button>
            {on && <div className="mt-3">{rows.map(([k]) => <TextRow key={k} k={k} c={c} save={save} api={api} />)}</div>}
          </div>
        );
      })}
      {!list.length && <p className={box}>Nessun testo contiene questa parola.</p>}
    </div>
  );
}

function TextRow({ k, c, save, api }: { k: string; c: SiteContent; save: Save; api: Api }) {
  const e = ALL_TEXTS[k];
  const [edit, setEdit] = useState(false);
  const [v, setV] = useState<Record<Locale, string>>(() => Object.fromEntries(LOCALES.map((l) => [l, textOf(c, k, l)])) as Record<Locale, string>);
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState<Locale>("it");
  const changed = Boolean(c.texts?.[k]);

  const start = () => {
    setV(Object.fromEntries(LOCALES.map((l) => [l, textOf(c, k, l)])) as Record<Locale, string>);
    setLang("it");
    setEdit(true);
  };
  const store = async (withTranslation: boolean) => {
    setBusy(true);
    let val = v;
    let done: string | undefined;
    if (withTranslation) {
      const r = await api("/api/admin/content", { method: "POST", body: JSON.stringify({ translate: v.it, from: "it" }) });
      const t = (r.json.texts ?? {}) as Partial<Record<Locale, string>>;
      val = { ...v, ...t };
      setV(val);
      const missing = LOCALES.filter((l) => !t[l]);
      if (missing.length) done = `Salvato in italiano. Da tradurre a mano: ${missing.map((l) => LOCALE_META[l].label).join(", ")}`;
    }
    if (await save({ texts: { [k]: val } }, done)) setEdit(false);
    setBusy(false);
  };

  return (
    <div className="border-t border-ink/10 py-3.5">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="text-sm font-bold opacity-60">{e.label}{changed && <span className="ml-2 text-red">modificato</span>}</p>
          {!edit && <p className="mt-0.5 break-words">{textOf(c, k, "it").replace(/\[\[[^|\]]+\|([^\]]+)\]\]/g, "$1")}</p>}
        </div>
        {!edit && <button type="button" onClick={start} className={`${small} flex-none bg-ink/10`}>Modifica</button>}
      </div>
      {edit && (
        <div className="mt-2.5">
          <div className="mb-2 flex gap-1">
            {LOCALES.map((l) => (
              <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={`h-10 min-w-10 rounded-[0.6rem] px-2 text-sm font-bold ${lang === l ? "bg-ink text-white" : "bg-ink/5"}`}>{LOCALE_META[l].label}</button>
            ))}
          </div>
          <textarea className={input} rows={e.long ? 6 : 2} value={v[lang]} onChange={(ev) => setV({ ...v, [lang]: ev.target.value })} aria-label={`${e.label}, ${LOCALE_META[lang].native}`} />
          {/\[\[/.test(v[lang]) && <p className="mt-1.5 text-sm opacity-70">Le parole tra doppie parentesi sono pulsanti: cambia solo la parte dopo la barra, come in [[where|parcheggi]].</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            {lang === "it" ? (
              <button type="button" disabled={busy || !v.it.trim()} onClick={() => void store(true)} className={`${small} bg-red text-white disabled:opacity-50`}>{busy ? "Un attimo…" : "Traduci e salva"}</button>
            ) : (
              <button type="button" disabled={busy} onClick={() => void store(false)} className={`${small} bg-red text-white disabled:opacity-50`}>{busy ? "Un attimo…" : "Salva"}</button>
            )}
            {lang === "it" && <button type="button" disabled={busy} onClick={() => void store(false)} className={`${small} bg-ink/10`}>Salva solo l&apos;italiano</button>}
            {changed && <button type="button" disabled={busy} onClick={() => void save({ texts: { [k]: null } }, "Rimesso il testo originale").then((ok) => ok && setEdit(false))} className={`${small} bg-ink/10`}>Testo originale</button>}
            <button type="button" onClick={() => setEdit(false)} className={`${small}`}>Chiudi</button>
          </div>
        </div>
      )}
    </div>
  );
}

const ACTIONS: Record<ButtonAction, string> = {
  menu: "Apre il menù", contact: "Va ai contatti", where: "Va a «Dove siamo»", call: "Chiama il locale",
  hours: "Mostra gli orari", hunger: "Va a «Quanta fame hai?»", order: "Apre l'ordine online", link: "Apre un link",
};

export function Buttons({ c, save, api }: { c: SiteContent; save: Save; api: Api }) {
  const [b, setB] = useState<SiteButton[]>(() => {
    const cur = structuredClone(c.buttons?.length ? c.buttons : DEFAULT_BUTTONS);
    while (cur.length < 5) cur.push({ label: { it: "" }, action: "link", on: false, url: "" });
    return cur;
  });
  const [busy, setBusy] = useState(false);
  const set = (i: number, p: Partial<SiteButton>) => setB(b.map((x, n) => (n === i ? { ...x, ...p } : x)));
  const store = async () => {
    setBusy(true);
    const out = await Promise.all(
      b.map(async (x, i) => {
        const before = (c.buttons?.length ? c.buttons : DEFAULT_BUTTONS)[i]?.label.it;
        if (!x.label.it || x.label.it === before) return x;
        const r = await api("/api/admin/content", { method: "POST", body: JSON.stringify({ translate: x.label.it, from: "it" }) });
        return { ...x, label: { it: x.label.it, ...((r.json.texts ?? {}) as SiteButton["label"]) } };
      })
    );
    await save({ buttons: out });
    setB(out);
    setBusy(false);
  };
  return (
    <div className="grid gap-3">
      <p>I cinque tasti sempre visibili in basso. Nomi corti: devono stare tutti su un telefono.</p>
      {b.map((x, i) => (
        <div key={i} className={`${box} grid gap-3 sm:grid-cols-[1fr_1fr_auto]`}>
          <input className={input} maxLength={16} value={x.label.it ?? ""} onChange={(e) => set(i, { label: { ...x.label, it: e.target.value } })} aria-label={`Nome del tasto ${i + 1}`} placeholder="Nome" />
          <select className={input} value={x.action} onChange={(e) => set(i, { action: e.target.value as ButtonAction })} aria-label={`Cosa fa il tasto ${i + 1}`}>
            {(Object.keys(ACTIONS) as ButtonAction[]).map((a) => <option key={a} value={a}>{ACTIONS[a]}</option>)}
          </select>
          <button type="button" role="switch" aria-checked={x.on} onClick={() => set(i, { on: !x.on })} className={`${small} ${x.on ? "bg-basil text-white" : "bg-ink/10"}`}>{x.on ? "Visibile" : "Nascosto"}</button>
          {x.action === "link" && <input className={`${input} sm:col-span-3`} type="url" value={x.url ?? ""} onChange={(e) => set(i, { url: e.target.value })} placeholder="https://" aria-label="Link" />}
        </div>
      ))}
      <button type="button" disabled={busy} onClick={() => void store()} className="btn w-fit">{busy ? "Un attimo…" : "Salva i pulsanti"}</button>
    </div>
  );
}

const DAYS = ["Domenica", "Lunedì", "Martedì", "Mercoledì", "Giovedì", "Venerdì", "Sabato"];

export function Hours({ c, save }: { c: SiteContent; save: Save }) {
  const [h, setH] = useState<Record<string, Range[]>>(() => structuredClone({ ...DEFAULT_HOURS, ...c.hours }));
  const set = (d: number, r: Range[]) => setH({ ...h, [d]: r });
  const bad = Object.values(h).some((rs) => rs.some(([a, b]) => !a || !b || a >= b));
  return (
    <div className="grid gap-3">
      <p>Da qui dipendono «Aperti ora», gli orari sulla pagina e le ore prenotabili.</p>
      {[1, 2, 3, 4, 5, 6, 0].map((d) => (
        <div key={d} className={`${box} flex flex-wrap items-center gap-x-5 gap-y-3`}>
          <span className="w-28 font-bold">{DAYS[d]}</span>
          <div className="flex flex-1 flex-wrap items-center gap-3">
            {h[d].length === 0 && <span className="opacity-60">chiuso</span>}
            {h[d].map((r, i) => (
              <span key={i} className="flex items-center gap-1.5">
                <input type="time" className={`${input} !w-auto`} value={r[0]} onChange={(e) => set(d, h[d].map((x, n) => (n === i ? [e.target.value, x[1]] : x)))} aria-label={`${DAYS[d]}, apertura`} />
                <input type="time" className={`${input} !w-auto`} value={r[1]} onChange={(e) => set(d, h[d].map((x, n) => (n === i ? [x[0], e.target.value] : x)))} aria-label={`${DAYS[d]}, chiusura`} />
                <button type="button" aria-label="Togli questa fascia" onClick={() => set(d, h[d].filter((_, n) => n !== i))} className="grid h-10 w-10 place-items-center rounded-[0.6rem] bg-ink/10 font-bold">×</button>
              </span>
            ))}
            {h[d].length < 3 && <button type="button" onClick={() => set(d, [...h[d], h[d].length ? ["19:00", "22:45"] : ["12:00", "14:30"]])} className={`${small} bg-ink/10`}>Aggiungi fascia</button>}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={bad} onClick={() => void save({ hours: h })} className="btn w-fit">Salva gli orari</button>
        <button type="button" onClick={() => setH(Object.fromEntries(DAYS.map((_, d) => [d, structuredClone(h[1])])))} className={`${small} bg-ink/10`}>Copia lunedì su tutti i giorni</button>
        {bad && <span className="font-bold text-red-deep">La chiusura deve venire dopo l&apos;apertura.</span>}
      </div>
    </div>
  );
}

const INFO: Record<keyof Info, [string, string?]> = {
  phone: ["Telefono"], email: ["Email"], street: ["Via e numero"], city: ["CAP e città"],
  mapsQuery: ["Indirizzo per Google Maps", "Quello che scriveresti nella ricerca di Maps"],
  facebook: ["Facebook", "Link completo. Vuoto: l'icona non si vede"], instagram: ["Instagram", "Link completo. Vuoto: l'icona non si vede"],
  wifiName: ["Nome del Wi-Fi"], wifiPassword: ["Password del Wi-Fi", "Vuota: sul sito c'è scritto di chiederla al tavolo"], cover: ["Coperto e servizio, € a persona"],
  company: ["Ragione sociale", "Il nome vero dell'azienda, per il fondo pagina e la privacy"], vat: ["Partita IVA", "Obbligatoria sul sito in Italia. Vuota: non si vede"],
};

export function Data({ c, save }: { c: SiteContent; save: Save }) {
  const [v, setV] = useState<Info>({ ...DEFAULT_INFO, ...c.info });
  return (
    <div className={`${box} grid gap-4 sm:grid-cols-2`}>
      {(Object.keys(INFO) as (keyof Info)[]).map((k) => (
        <label key={k} className="grid gap-1 self-start">
          <span className="font-bold">{INFO[k][0]}</span>
          <input className={input} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />
          {INFO[k][1] && <span className="text-sm opacity-70">{INFO[k][1]}</span>}
        </label>
      ))}
      <button type="button" onClick={() => void save({ info: v })} className="btn w-fit sm:col-span-2">Salva i contatti</button>
    </div>
  );
}

const PHOTO: Partial<Record<ImageKey, [string, string]>> = {
  entrance: ["Ingresso", "In «Dove siamo». Orizzontale"],
  logoNight: ["Logo su nero", "In apertura e in fondo. PNG o WebP trasparente"],
  facade: ["Facciata accesa", "In apertura. Stesse proporzioni, cielo trasparente"],
  facadeOff: ["Facciata spenta", "La stessa foto, scura"],
  pizza1: ["Pizza 1", "Caricamento e «Quanta fame hai?». Tonda, sfondo trasparente"],
  pizza2: ["Pizza 2", "Tonda, sfondo trasparente"],
  pizza3: ["Pizza 3", "Tonda, sfondo trasparente"],
  pizza4: ["Pizza 4", "Tonda, sfondo trasparente"],
};

/** Zmniejsza zdjęcie z telefonu (nawet 12 MB) do lekkiego WebP jeszcze przed wysłaniem. */
export async function shrink(file: File, max = 1800): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement("canvas");
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext("2d")!.drawImage(bmp, 0, 0, cv.width, cv.height);
  const out = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/webp", 0.86));
  if (!out) throw new Error("webp");
  // starsze Safari nie zapisuje WebP i oddaje PNG: serwer przyjmie oba
  return out;
}

export async function uploadPhoto(file: File, secret: string): Promise<string> {
  const blob = await shrink(file);
  const f = new FormData();
  f.append("file", new File([blob], "foto", { type: blob.type }));
  const r = await fetch("/api/admin/upload", { method: "POST", headers: { "x-admin-secret": secret }, body: f });
  const j = (await r.json().catch(() => ({}))) as { ok?: boolean; url?: string; error?: string };
  if (!j.ok || !j.url) throw new Error(j.error ?? String(r.status));
  return j.url;
}

export function Photos({ c, save, secret, say }: { c: SiteContent; save: Save; secret: string; say: (t: string) => void }) {
  const [busy, setBusy] = useState<ImageKey | null>(null);
  const pick = async (k: ImageKey, f?: File) => {
    if (!f) return;
    setBusy(k);
    try {
      await save({ images: { [k]: await uploadPhoto(f, secret) } });
    } catch (e) {
      say(`Foto non caricata: ${e instanceof Error ? e.message : "errore"}`);
    }
    setBusy(null);
  };
  return (
    <div className="grid gap-3">
      <p>Le foto dei piatti si cambiano nella scheda Menu, aprendo il piatto.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {(Object.keys(PHOTO) as ImageKey[]).map((k) => (
          <div key={k} className={box}>
            <div className={`grid aspect-[16/9] place-items-center overflow-hidden rounded-[0.9rem] ${k.startsWith("logoN") || k.startsWith("fac") ? "bg-night" : "bg-ink/5"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.images?.[k] || DEFAULT_IMAGES[k]} alt="" className={`max-h-full max-w-full object-contain ${busy === k ? "opacity-30" : ""}`} />
            </div>
            <p className="mt-3 font-bold">{PHOTO[k]![0]}</p>
            <p className="text-sm opacity-70">{PHOTO[k]![1]}</p>
            <div className="mt-3 flex gap-2">
              <label className={`${small} cursor-pointer bg-red text-white`}>
                {busy === k ? "Carico…" : "Cambia foto"}
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => void pick(k, e.target.files?.[0])} />
              </label>
              {c.images?.[k] && <button type="button" onClick={() => void save({ images: { [k]: null } })} className={`${small} bg-ink/10`}>Originale</button>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const COLOR: Record<ColorKey, [string, string]> = {
  red: ["Pomodoro", "Benvenuti, titoli, tasti"],
  pink: ["Mortadella", "Titoli sul nero e sul verde, sfumature, caricamento"],
  basil: ["Basilico", "Quanta fame hai?"],
  night: ["Notte", "Apertura, dove siamo, fondo pagina"],
  amber: ["Lampade", "Il segno «aperti ora»"],
};

export function Colors({ c, save }: { c: SiteContent; save: Save }) {
  const [v, setV] = useState<Record<ColorKey, string>>({ ...DEFAULT_COLORS, ...c.colors });
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lum = (h: string) => {
    const f = (i: number) => {
      const x = parseInt(h.slice(i, i + 2), 16) / 255;
      return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(1) + 0.7152 * f(3) + 0.0722 * f(5);
  };
  const contrast = (a: string, b: string) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  const weak = contrast(v.red, v.pink) < 3 || contrast(v.red, "#ffffff") < 4.5 || contrast(v.pink, v.basil) < 4.5;
  const change = (k: ColorKey, hex: string) => {
    setV({ ...v, [k]: hex });
    clearTimeout(t.current);
    t.current = setTimeout(() => void save({ colors: { [k]: hex } }), 700);
  };
  return (
    <div className="grid gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {COLOR_KEYS.map((k) => (
          <label key={k} className={`${box} flex cursor-pointer items-center gap-4`}>
            <input type="color" value={v[k]} onChange={(e) => change(k, e.target.value)} className="h-16 w-16 flex-none cursor-pointer appearance-none rounded-[0.9rem] border-0 bg-transparent p-0" />
            <span>
              <span className="block font-bold">{COLOR[k][0]}</span>
              <span className="block text-sm opacity-70">{COLOR[k][1]}</span>
            </span>
          </label>
        ))}
      </div>
      {weak && <p className="font-bold text-red-deep">Con questi colori alcune scritte si leggono male. Scurisci il rosso o schiarisci il rosa.</p>}
      <button type="button" onClick={() => { setV(DEFAULT_COLORS); void save({ colors: null }, "Rimessi i colori originali"); }} className={`${small} w-fit bg-ink/10`}>Colori originali</button>
    </div>
  );
}
