import "server-only";
import { randomUUID } from "node:crypto";
import type { Row } from "./store";

/**
 * PRZYKŁADOWE dane do wersji demo: zmyślone osoby (adresy example.com) i zmyślone liczby,
 * żeby panel było na czym pokazać. Prawdziwych danych gości tu nie ma i nie będzie.
 */
const DAY = 86_400_000;
const at = (days: number, h: number, m = 0) => {
  const d = new Date(Date.now() - days * DAY);
  d.setUTCHours(h, m, 0, 0);
  return new Date(Math.min(d.getTime(), Date.now() - 60_000)).toISOString();
};

export function samples(next: () => number): Record<string, Row[]> {
  const counters: Row[] = [];
  const rome = (ago: number) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date(Date.now() - ago * DAY));
  let r = 7;
  const rnd = () => ((r = (r * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 29; i >= 0; i--) {
    const day = rome(i);
    const wd = new Date(`${day}T12:00:00Z`).getUTCDay();
    const v = Math.round((wd === 5 || wd === 6 ? 74 : wd === 0 ? 58 : 34) * (0.8 + rnd() * 0.5));
    const add = (key: string, n: number) => n > 0 && counters.push({ day, key, n: Math.round(n) });
    add("view", v);
    [["it", 0.58], ["en", 0.14], ["de", 0.12], ["fr", 0.09], ["pl", 0.05], ["es", 0.02]].forEach(([l, k]) => add(`lang:${l}`, v * Number(k)));
    [["phone", 0.81], ["desk", 0.15], ["tablet", 0.04]].forEach(([l, k]) => add(`dev:${l}`, v * Number(k)));
    add("cta:call", v * 0.13);
    add("cta:where", v * 0.09);
    add("chat:open", v * 0.08);
    add("chat:msg", v * 0.21);
    add("news:on", v * 0.025);
    [["Bufalina", 0.19], ["Amatriciana 2.0", 0.16], ["Diavola", 0.13], ["Smashburger", 0.09], ["Tiramisù", 0.08], ["Taglierino Spabi", 0.07]].forEach(([l, k]) => add(`dish:${l}`, v * Number(k)));
  }

  const chats: Row[] = [];
  const lines: Row[] = [];
  const talk = (c: Row, l: [string, string, string][]) => {
    const id = randomUUID();
    const last = l[l.length - 1][2];
    chats.push({ id, token: randomUUID(), email: null, verified_at: null, name: null, lang: "it", country: "IT", device: "phone", human: false, meta: null, created_at: l[0][2], last_at: last, unread: 0, msgs: l.filter((x) => x[0] === "user").length, ...c });
    for (const [role, body, when] of l) lines.push({ id: next(), chat_id: id, role, body, section: "menu", created_at: when });
  };
  talk({ email: "anna@example.com", verified_at: at(1, 17), lang: "pl", country: "PL", unread: 1 }, [
    ["user", "Czy macie pizzę bez laktozy?", at(1, 16, 40)],
    ["assistant", "Marinara jest bez sera: pomidor, czosnek, oregano i oliwa. Laktozę potwierdź jeszcze z obsługą, bo w kuchni są ślady.", at(1, 16, 40)],
    ["user", "Super, a można przyjść z psem?", at(1, 16, 42)],
    ["assistant", "Jasne, psy są u nas zawsze mile widziane.", at(1, 16, 42)],
    ["user", "To będziemy jutro o 20, cztery osoby. Czy trzeba dzwonić?", at(0, 9, 12)],
  ]);
  talk({ email: "jonas@example.com", verified_at: at(3, 18), lang: "de", country: "DE" }, [
    ["user", "Habt ihr heute Abend offen?", at(3, 17, 5)],
    ["assistant", "Ja, heute von 19:00 bis 22:45 Uhr. Einen Tisch reservierst du am besten kurz am Telefon.", at(3, 17, 5)],
  ]);
  talk({ lang: "it" }, [
    ["user", "Che pizza mi consigli se mi piace il piccante?", at(0, 8, 30)],
    ["assistant", "La Super Diavola: salsiccia piccante, 'nduja e olio al peperoncino.", at(0, 8, 30)],
  ]);

  const messages: Row[] = [
    { id: next(), name: "Marta", email: "marta@example.com", phone: "+39 333 0000000", body: "Buongiorno, vorremmo festeggiare un compleanno sabato, siamo in 14. È possibile avere la veranda?", read: false, created_at: at(0, 7, 50) },
    { id: next(), name: "Luc", email: "luc@example.com", phone: "+33 600000000", body: "Facciamo in tempo per una cena alle 22:15?\n\n— originale (fr): Est-ce trop tard pour dîner à 22h15 ?", read: true, created_at: at(4, 18, 20) },
  ];
  const subscribers: Row[] = [
    ["anna@example.com", "pl", ["new", "offer"], 1], ["marta@example.com", "it", ["new", "event"], 5], ["jonas@example.com", "de", ["offer"], 9], ["ellie@example.com", "en", ["new", "offer", "event", "hours"], 12], ["paolo@example.com", "it", ["event", "hours"], 20],
  ].map(([email, lang, topics, ago]) => ({ id: randomUUID(), email, lang, topics, token: randomUUID(), verified_at: at(Number(ago), 12), unsub_at: null, created_at: at(Number(ago), 12) }));
  return { site_counters: counters, guest_chats: chats, guest_chat_lines: lines, messages, subscribers };
}
