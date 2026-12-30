"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Buttons, Colors, Data, Hours, Photos, SECTION_LABEL, Texts, type Api } from "@/components/admin/SiteEditor";
import { SECTIONS, type SiteContent } from "@/content/model";
import type { ReportCfg } from "@/lib/report";
import type { Item } from "./Menu";
import { ago, Card, Icon, inp, Label, main, Row, Seg, Sheet, spring, Toggle, Twice, useDesk, usePoll } from "./ui";

/** SITO: wszystko, co widać na stronie, w jednej krótkiej liście. */

export const PAGES: Record<string, { t: string; icon: string; words: string }> = {
  banner: { t: "Cartello", icon: "tag", words: "banner cartello avviso novità evidenza" },
  news: { t: "Newsletter", icon: "mail", words: "newsletter email iscritti posta" },
  testi: { t: "Testi", icon: "text", words: "testi parole traduzioni lingue titolo descrizione" },
  orari: { t: "Orari", icon: "clock", words: "orari apertura chiusura giorni" },
  dati: { t: "Contatti e Wi-Fi", icon: "phone", words: "telefono email indirizzo wifi coperto facebook instagram partita iva" },
  foto: { t: "Foto del sito", icon: "photo", words: "foto logo ingresso facciata" },
  colori: { t: "Colori", icon: "color", words: "colori rosso sfondo" },
  pulsanti: { t: "Pulsanti", icon: "grid", words: "pulsanti tasti menu link" },
  sezioni: { t: "Cosa si vede", icon: "eye", words: "sezioni nascondi mostra chat assistente fame pulsante nuvolette" },
  report: { t: "Riepilogo", icon: "chart", words: "report riepilogo telegram giorni ora" },
};
const PARTS: [string, string][] = [["visits", "Visite"], ["dishes", "Piatti più aperti"], ["chats", "Chat"], ["messages", "Messaggi"], ["orders", "Ordini"], ["news", "Newsletter"]];
const WD = [[1, "L"], [2, "M"], [3, "M"], [4, "G"], [5, "V"], [6, "S"], [0, "D"]] as const;
const TOPICS = [["new", "Piatti nuovi"], ["offer", "Offerte"], ["event", "Serate"], ["hours", "Orari"]] as const;

export default function Site({ page: start, dish, logout }: { page?: string; dish?: number; logout: () => void }) {
  const { api, say, secret } = useDesk();
  const [c, setC] = useState<SiteContent | null>(null);
  const [flags, setFlags] = useState<Record<string, unknown>>({});
  const [page, setPage] = useState<string | null>(start ?? null);
  const load = usePoll(async () => {
    const [a, b] = await Promise.all([api<{ content: SiteContent }>("/api/admin/content"), api<{ settings: Record<string, unknown> }>("/api/admin/settings")]);
    if (a.ok) setC(a.content);
    if (b.ok) setFlags(b.settings);
  }, 15_000, !page);

  /** Edytory treści używają starszego kształtu odpowiedzi { status, json }. */
  const old: Api = async (path, init) => ({ status: 200, json: await api(path, init?.body ? JSON.parse(String(init.body)) : undefined, init?.method) });
  const post = async (body: Record<string, unknown>, done: string) => {
    const j = await api<{ content: SiteContent }>("/api/admin/content", body);
    if (j.ok) setC(j.content);
    say(j.ok ? done : `Non salvato: ${j.error ?? ""}`, !j.ok);
    return Boolean(j.ok);
  };
  const save = (patch: Record<string, unknown>, done = "Salvato, è già sul sito") => post({ patch }, done);
  const flag = async (key: string, value: unknown, done = "Fatto") => {
    setFlags((f) => ({ ...f, [key]: value }));
    const j = await api("/api/admin/settings", { key, value });
    say(j.ok ? done : "Non salvato, riprova", !j.ok);
    if (!j.ok) void load();
  };
  const locked = flags.construction_gate === true;
  const rep = (flags.report ?? {}) as Partial<ReportCfg>;
  const val: Record<string, string | undefined> = {
    banner: c?.banner?.on ? c.banner.text.it : "Spento",
    report: rep.on === false || flags.reports_enabled === false ? "Spento" : `alle ${rep.time ?? "21:45"}`,
  };

  return (
    <div className="grid grid-cols-1 gap-4">
      <motion.button type="button" layout onClick={() => void flag("construction_gate", !locked, locked ? "Il sito è aperto" : "Il sito è chiuso con password")} className={`flex items-center gap-4 rounded-[1.4rem] px-5 py-5 text-left transition-colors duration-500 ${locked ? "bg-red text-white" : "bg-basil text-white"}`}>
        <motion.span key={String(locked)} initial={{ rotate: -25, scale: 0.6 }} animate={{ rotate: 0, scale: 1 }} transition={spring}><Icon n={locked ? "lock" : "open"} className="h-9 w-9" /></motion.span>
        <span className="min-w-0 flex-1">
          <span className="font-display block text-[1.5rem]">{locked ? "Sito chiuso" : "Sito aperto"}</span>
          <span className="block opacity-80">{locked ? "Si entra solo con la password" : "Tocca per chiuderlo con password"}</span>
        </span>
      </motion.button>

      <Card>
        {["banner", "news"].map((k) => <Row key={k} icon={PAGES[k].icon} label={PAGES[k].t} value={val[k]} onClick={() => setPage(k)} />)}
      </Card>
      <Card>
        {["testi", "orari", "dati", "foto", "colori", "pulsanti", "sezioni"].map((k) => <Row key={k} icon={PAGES[k].icon} label={PAGES[k].t} onClick={() => setPage(k)} />)}
      </Card>
      <Card>
        <Row icon="chart" label="Riepilogo" value={val.report} onClick={() => setPage("report")} />
        <Row icon="bell" label="Notifiche Telegram"><Toggle on={flags.notifications_enabled !== false} label="Notifiche Telegram" set={(v) => void flag("notifications_enabled", v)} /></Row>
        <Row icon="menu" label="Ordini online"><Toggle on={flags.ordering_enabled === true} label="Ordini online" set={(v) => void flag("ordering_enabled", v)} /></Row>
      </Card>
      <Card>
        <Row icon="site" label="Apri il sito" onClick={() => window.open("/", "_blank")} />
        <Row icon="undo" label="Annulla l’ultima modifica" onClick={() => void post({ undo: true }, "Tornato a prima")} />
        <Row icon="grid" label="Pannello completo" value="Ordini, importa menù da PDF" onClick={() => location.assign("/admin/classico")} />
        <Row icon="door" label="Esci" onClick={logout} danger />
      </Card>

      <Sheet open={Boolean(page && c)} close={() => setPage(null)} tall={page !== "report" && page !== "banner"} title={page ? PAGES[page]?.t : ""}>
        {page && c && (
          <div className="pb-6">
            {page === "banner" && <BannerPage c={c} save={save} dish={dish} done={() => setPage(null)} />}
            {page === "news" && <NewsPage />}
            {page === "report" && <ReportPage cfg={rep} off={flags.reports_enabled === false} set={(r) => { void flag("report", r, "Salvato"); if (flags.reports_enabled === false && r.on) void flag("reports_enabled", true); }} />}
            {page === "testi" && <Texts c={c} save={save} api={old} />}
            {page === "orari" && <Hours c={c} save={save} />}
            {page === "dati" && <Data c={c} save={save} />}
            {page === "foto" && <Photos c={c} save={save} secret={secret} say={(t) => say(t, true)} />}
            {page === "colori" && <Colors c={c} save={save} />}
            {page === "pulsanti" && <Buttons c={c} save={save} api={old} />}
            {page === "sezioni" && (
              <Card>
                {SECTIONS.map((s) => (
                  <div key={s} className="flex min-h-[4.1rem] items-center gap-3 border-t border-ink/10 px-4 py-2.5 first:border-0">
                    <span className="min-w-0 flex-1"><span className="block text-[1.08rem] font-bold">{SECTION_LABEL[s][0]}</span><span className="block text-[0.95rem] opacity-60">{SECTION_LABEL[s][1]}</span></span>
                    <Toggle on={c.sections?.[s] !== false} label={SECTION_LABEL[s][0]} set={(v) => void save({ sections: { [s]: v ? null : false } }, v ? "Si vede" : "Nascosto")} />
                  </div>
                ))}
              </Card>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}

function useDishes() {
  const { api } = useDesk();
  const [l, setL] = useState<Item[]>([]);
  useEffect(() => {
    void api<{ items: Item[] }>("/api/admin/menu").then((j) => j.ok && setL(j.items.filter((x) => !x.hidden && !/^(aggiunt|sostituz)/.test(x.category_id))));
  }, [api]);
  return l;
}

function BannerPage({ c, save, dish, done }: { c: SiteContent; save: (p: Record<string, unknown>, d?: string) => Promise<boolean>; dish?: number; done: () => void }) {
  const { api } = useDesk();
  const items = useDishes();
  const [text, setText] = useState(dish ? "" : (c.banner?.text.it ?? ""));
  const [id, setId] = useState(dish ? "" : (c.banner?.dish ?? ""));
  const [until, setUntil] = useState(c.banner?.until ?? "");
  const [busy, setBusy] = useState(false);
  // przyszliśmy z dania: tekst i link są już gotowe
  useEffect(() => {
    const it = dish && items.find((x) => x.id === dish);
    if (!it) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setId(`${it.category_id}/${it.name}`);
    setText((t) => t || (it.tag === "offer" ? `${it.name} in offerta${it.price ? `, € ${it.price}` : ""}` : `Novità: ${it.name}`));
  }, [dish, items]);
  const put = async () => {
    setBusy(true);
    const r = await api<{ texts: Record<string, string> }>("/api/admin/content", { translate: text.trim(), from: "it" });
    const ok = await save({ banner: { on: true, text: { it: text.trim(), ...(r.texts ?? {}) }, dish: id || null, until: until || null } }, "Il cartello è sul sito");
    setBusy(false);
    if (ok) done();
  };
  return (
    <div className="grid grid-cols-1 gap-4">
      <p className="rounded-[1.1rem] bg-amber px-4 py-3.5 text-[1.05rem] font-bold">{text || "Il testo si vede così"}</p>
      <Label t="Testo, si traduce da solo"><textarea rows={2} maxLength={120} className={`${inp} resize-none`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Stasera musica dal vivo in veranda" /></Label>
      <Label t="Porta al piatto">
        <select className={inp} value={id} onChange={(e) => setId(e.target.value)}>
          <option value="">Al menù</option>
          {items.map((x) => <option key={x.id} value={`${x.category_id}/${x.name}`}>{x.name}</option>)}
        </select>
      </Label>
      <Label t="Fino al (se vuoi)"><input type="date" className={inp} value={until} onChange={(e) => setUntil(e.target.value)} /></Label>
      <button type="button" disabled={!text.trim() || busy} onClick={() => void put()} className={main}>{busy ? "Traduco…" : "Metti sul sito"}</button>
      {c.banner?.on && <button type="button" onClick={() => void save({ banner: { on: false } }, "Cartello tolto").then(done)} className="min-h-12 rounded-[1rem] bg-ink/[0.07] font-bold">Togli dal sito</button>}
    </div>
  );
}

function NewsPage() {
  const { api, say } = useDesk();
  const items = useDishes();
  const [d, setD] = useState<{ total: number; by: Record<string, number>; sent: { id: number; kind: string; to_email: string; subject: string; html: string | null; status: string; created_at: string }[] } | null>(null);
  const [topic, setTopic] = useState<string>("new");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [dish, setDish] = useState("");
  const [busy, setBusy] = useState(false);
  const [see, setSee] = useState<string | null>(null);
  const load = usePoll(async () => {
    const j = await api<NonNullable<typeof d>>("/api/admin/news");
    if (j.ok) setD(j);
  }, 15_000);
  const n = d?.by[topic] ?? 0;
  const send = async () => {
    setBusy(true);
    const j = await api<{ sent: number }>("/api/admin/news", { title, text, topic, dishId: dish ? Number(dish) : undefined });
    setBusy(false);
    if (!j.ok) return say(String(j.error), true);
    say(`Inviata a ${j.sent}`);
    setTitle("");
    setText("");
    void load();
  };
  return (
    <div className="grid grid-cols-1 gap-4">
      <p><span className="big text-[3rem]">{d?.total ?? "–"}</span> <span className="font-bold opacity-60">iscritti</span></p>
      <div className="grid grid-cols-2 gap-2">
        {TOPICS.map(([k, l]) => <button key={k} type="button" aria-pressed={topic === k} onClick={() => setTopic(k)} className={`flex min-h-12 items-center justify-between rounded-[1rem] px-4 font-bold transition-colors ${topic === k ? "bg-ink text-white" : "bg-white"}`}>{l}<span className="tabular-nums opacity-60">{d?.by[k] ?? 0}</span></button>)}
      </div>
      <input className={`${inp} font-bold`} value={title} maxLength={90} onChange={(e) => setTitle(e.target.value)} placeholder="Titolo" aria-label="Titolo" />
      <textarea rows={4} className={`${inp} resize-none`} value={text} onChange={(e) => setText(e.target.value)} placeholder="Due righe in italiano: ognuno la riceve nella sua lingua" aria-label="Testo" />
      <select className={inp} value={dish} onChange={(e) => setDish(e.target.value)} aria-label="Piatto con foto">
        <option value="">Senza piatto</option>
        {items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
      <Twice label={busy ? "Invio…" : n ? `Invia a ${n}` : "Nessun iscritto per questo"} sure={`Tocca ancora: parte a ${n}`} run={() => n && title.trim() && text.trim() ? void send() : say(n ? "Scrivi titolo e testo" : "Nessun iscritto per questo argomento", true)} className="!bg-red !text-white" />
      {d && d.sent.length > 0 && (
        <section className="pt-2">
          <h3 className="font-display mb-2 text-[1.25rem]">Partite dal sito</h3>
          <Card>
            {d.sent.map((m) => (
              <button key={m.id} type="button" disabled={!m.html} onClick={() => setSee(m.html)} className="flex w-full items-center gap-3 border-t border-ink/10 px-4 py-3 text-left first:border-0">
                <span className="min-w-0 flex-1"><span className="block truncate font-bold">{m.kind === "code" ? "Codice di conferma" : m.subject}</span><span className="block truncate text-[0.93rem] opacity-60">{m.to_email}</span></span>
                <span className="flex-none text-right text-[0.88rem] opacity-50">{ago(m.created_at)}{m.status === "demo" && <span className="block">demo</span>}{m.status === "error" && <span className="block font-bold text-red">errore</span>}</span>
              </button>
            ))}
          </Card>
        </section>
      )}
      <Sheet open={Boolean(see)} close={() => setSee(null)} tall title="Anteprima">{see && <iframe title="Anteprima e-mail" srcDoc={see} sandbox="" className="h-[74dvh] w-full rounded-[1.2rem] border-0 bg-white" />}</Sheet>
    </div>
  );
}

function ReportPage({ cfg, off, set }: { cfg: Partial<ReportCfg>; off: boolean; set: (r: ReportCfg) => void }) {
  const [r, setR] = useState<ReportCfg>({ on: cfg.on !== false && !off, days: cfg.days ?? [0, 1, 2, 3, 4, 5, 6], time: cfg.time ?? "21:45", parts: cfg.parts ?? (PARTS.map(([k]) => k) as ReportCfg["parts"]) });
  const put = (p: Partial<ReportCfg>) => {
    const n = { ...r, ...p };
    if (!n.days.length || !n.parts.length) return;
    setR(n);
    set(n);
  };
  return (
    <div className="grid grid-cols-1 gap-5">
      <Seg id="rep" value={r.on ? "on" : "off"} set={(v) => put({ on: v === "on" })} items={[["on", "Acceso"], ["off", "Spento"]]} />
      <div className={`grid grid-cols-1 gap-5 transition-opacity duration-300 ${r.on ? "" : "pointer-events-none opacity-35"}`}>
        <div className="grid grid-cols-7 gap-1.5">
          {WD.map(([d, l]) => <button key={d} type="button" aria-pressed={r.days.includes(d)} aria-label={["domenica", "lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato"][d]} onClick={() => put({ days: r.days.includes(d) ? r.days.filter((x) => x !== d) : [...r.days, d] })} className={`h-12 rounded-[0.9rem] font-bold transition-colors ${r.days.includes(d) ? "bg-ink text-white" : "bg-white"}`}>{l}</button>)}
        </div>
        <label className="flex items-center justify-between gap-4"><span className="font-bold">Alle</span><input type="time" value={r.time} onChange={(e) => e.target.value && put({ time: e.target.value })} className={`${inp} !w-auto font-display !text-[1.6rem]`} /></label>
        <Card>
          {PARTS.map(([k, l]) => (
            <div key={k} className="flex min-h-14 items-center gap-3 border-t border-ink/10 px-4 first:border-0">
              <span className="flex-1 font-bold">{l}</span>
              <Toggle on={r.parts.includes(k as ReportCfg["parts"][number])} label={l} set={(v) => put({ parts: v ? [...r.parts, k as ReportCfg["parts"][number]] : r.parts.filter((x) => x !== k) })} />
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
