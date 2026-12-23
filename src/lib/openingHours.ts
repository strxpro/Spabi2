/**
 * Godziny otwarcia Spabi Next + generowanie dostępnych godzin odbioru
 * i profesjonalne wyliczanie czasu przygotowania. Wszystko liczone w strefie
 * restauracji (Europe/Rome), niezależnie od strefy klienta (turyści!).
 */

import { DEFAULT_HOURS } from "@/content/model";

export const TZ = "Europe/Rome";

const HM = (h: number, m: number) => h * 60 + m;
type Range = [number, number];

/** Godziny otwarcia: 0 = niedziela … 6 = sobota. Zmienia je panel (Sito → Orari) albo bot. */
const toRanges = (h: Record<string, [string, string][]>): Record<number, Range[]> =>
  Object.fromEntries(
    Object.entries(h).map(([d, rs]) => [
      Number(d),
      rs.map(([a, b]): Range => {
        const [ah, am] = a.split(":").map(Number);
        const [bh, bm] = b.split(":").map(Number);
        return [HM(ah, am), HM(bh, bm)];
      }),
    ])
  );

export let OPENING: Record<number, Range[]> = toRanges(DEFAULT_HOURS);

/** Nakłada godziny z bazy (brak wpisu = domyślne z src/content/model.ts). */
export function applyHours(h: Record<string, [string, string][]> | undefined) {
  OPENING = toRanges({ ...DEFAULT_HOURS, ...h });
}

export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/** Co dzieje się teraz: otwarte do…, otwieramy dziś o…, otwieramy innego dnia o… */
export type OpenStatus =
  | { kind: "open"; until: string }
  | { kind: "today"; at: string }
  | { kind: "day"; at: string; weekday: number; date: Date }
  | { kind: "closed" };

export function openStatus(d: Date = new Date()): OpenStatus {
  const now = romeParts(d);
  const today = OPENING[now.weekday] ?? [];
  const cur = today.find(([a, b]) => now.minutes >= a && now.minutes < b);
  if (cur) return { kind: "open", until: hhmm(cur[1]) };
  const later = today.find(([a]) => a > now.minutes);
  if (later) return { kind: "today", at: hhmm(later[0]) };
  for (let i = 1; i <= 7; i++) {
    const wd = (now.weekday + i) % 7;
    const first = OPENING[wd]?.[0];
    if (first) return { kind: "day", at: hhmm(first[0]), weekday: wd, date: new Date(d.getTime() + i * 86400000) };
  }
  return { kind: "closed" };
}

/** Godziny do wyboru stolika w danym dniu (co 30 min, plus ostatnia godzina). */
export function tableTimes(weekday: number): { lunch: string[]; dinner: string[] } {
  const out = { lunch: [] as string[], dinner: [] as string[] };
  for (const [a, b] of OPENING[weekday] ?? []) {
    const list = a < HM(16, 0) ? out.lunch : out.dinner;
    for (let m = a; m < b; m += 30) list.push(hhmm(m));
    if (list.at(-1) !== hhmm(b)) list.push(hhmm(b));
  }
  return out;
}

const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Rozbicie chwili na komponenty ściany zegara w strefie Rzymu. */
export function romeParts(d: Date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: TZ,
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value])) as Record<string, string>;
  const hour = Number(p.hour) % 24;
  const minute = Number(p.minute);
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour,
    minute,
    weekday: WD[p.weekday] ?? d.getDay(),
    minutes: hour * 60 + minute,
  };
}

/** Zamienia „ścianę zegara" w Rzymie (y,mo,d,hh,mm) na prawdziwy instant (Date). */
export function romeWallToDate(y: number, mo: number, d: number, hh: number, mm: number): Date {
  const utcGuess = new Date(Date.UTC(y, mo - 1, d, hh, mm));
  const tzWall = new Date(utcGuess.toLocaleString("en-US", { timeZone: TZ }));
  const diff = utcGuess.getTime() - tzWall.getTime();
  return new Date(utcGuess.getTime() + diff);
}

export type Slot = { value: string; label: string; today: boolean; date: string; window: "lunch" | "dinner" };

/**
 * Dostępne godziny odbioru (co `stepMin`, min. `minLeadMin` do przodu),
 * w oknach otwarcia na dziś i kolejne dni (`horizonDays`).
 */
export function availableSlots(opts: { minLeadMin?: number; stepMin?: number; horizonDays?: number } = {}): Slot[] {
  const minLead = opts.minLeadMin ?? 30;
  const step = opts.stepMin ?? 15;
  const horizon = opts.horizonDays ?? 3;

  const now = romeParts();
  const earliest = now.minutes + minLead; // najwcześniejsza minuta „ściany" dziś
  const day0 = romeWallToDate(now.year, now.month, now.day, 12, 0);
  const slots: Slot[] = [];

  for (let off = 0; off < horizon; off++) {
    const dp = romeParts(new Date(day0.getTime() + off * 86400000));
    const ranges = OPENING[dp.weekday] ?? [];
    for (const [openMin, closeMin] of ranges) {
      const start = Math.ceil(openMin / step) * step;
      for (let t = start; t <= closeMin - step; t += step) {
        if (off === 0 && t < earliest) continue;
        const hh = Math.floor(t / 60);
        const mm = t % 60;
        const dt = romeWallToDate(dp.year, dp.month, dp.day, hh, mm);
        slots.push({
          value: dt.toISOString(),
          label: `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`,
          today: off === 0,
          date: `${String(dp.day).padStart(2, "0")}.${String(dp.month).padStart(2, "0")}`,
          window: hh < 16 ? "lunch" : "dinner",
        });
      }
    }
  }
  return slots;
}

/** Czy w tej chwili jest otwarte (można odebrać „od razu"). */
export function isOpenNow(): boolean {
  const now = romeParts();
  return (OPENING[now.weekday] ?? []).some(([o, c]) => now.minutes >= o && now.minutes <= c);
}

/**
 * Profesjonalne, deterministyczne wyliczenie czasu przygotowania (min):
 * baza 15 min + 5 min/szt., z buforem w godzinach szczytu (obiad/kolacja).
 * `pickupMinutes` — minuta „ściany" planowanego odbioru (jeśli na godzinę).
 */
export function estimatePrep(totalQty: number, pickupMinutes?: number): number {
  let m = 15 + totalQty * 5;
  const at = pickupMinutes ?? romeParts().minutes;
  if (at >= HM(19, 30) && at <= HM(21, 30)) m += 10; // szczyt kolacyjny
  else if (at >= HM(12, 30) && at <= HM(13, 30)) m += 5; // szczyt obiadowy
  return Math.min(80, Math.max(15, Math.round(m / 5) * 5));
}
