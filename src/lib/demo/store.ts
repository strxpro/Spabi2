import "server-only";
import { MENU } from "@/lib/menuData";
import { better, markOf, type Mark } from "./mark";
import { samples } from "./samples";

/**
 * DANE WERSJI DEMO, bez bazy i bez płatnego magazynu.
 * Na serwerze trzyma je mała funkcja /api/demo/mem (src/lib/demo/mem.ts), na komputerze plik.
 * Demo nie dotyka prawdziwej bazy lokalu i nie widzi danych gości.
 */

export type Row = Record<string, unknown>;
export type State = Partial<Mark> & { seq: number; t: Record<string, Row[]> };
/** Podniesienie numeru zaczyna demo od nowa z aktualną kartą i przykładami. */
export const SEED = 6;

const KEY = process.env.DEMO_KEY ?? "";
const HOST = process.env.DEMO_MEM_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
const shared = () => Boolean(KEY && HOST);
const FILE = process.env.DEMO_FILE || "/tmp/spabi-demo.json";

type Mem = { s: State; at: number };
const G = globalThis as unknown as { __spabiDemo?: Mem };

export function seed(): State {
  let id = 1;
  const now = new Date().toISOString();
  const cats: Row[] = [];
  const items: Row[] = [];
  MENU.forEach((c, i) => {
    cats.push({ id: c.id, title: c.title, kicker: c.kicker ?? null, footnote: c.footnote ?? null, sort: i * 10 });
    c.items.forEach((x, j) =>
      items.push({
        id: id++, category_id: c.id, name: x.name, ing: x.ing ?? null, price: x.price ?? null, note: x.note ?? null, slug: x.slug ?? null,
        sort: j * 10, allergens: x.allergens ?? null, hidden: false, photo_url: null, tag: null, old_price: null, updated_at: now,
      })
    );
  });
  const settings: Row[] = Object.entries({ ordering_enabled: false, gallery_enabled: false, gallery_photos: [], construction_gate: false, reports_enabled: true, notifications_enabled: true }).map(
    ([key, value]) => ({ key, value, updated_at: now })
  );
  const extra = samples(() => id++);
  return { v: SEED, born: `${now}-${crypto.randomUUID().slice(0, 8)}`, rev: 1, own: 0, tag: crypto.randomUUID(), seq: id, t: { menu_categories: cats, menu_items: items, site_settings: settings, ...extra } };
}

const ask = (q: string, init: RequestInit = {}) =>
  fetch(`${HOST}/api/demo/mem${q}`, { ...init, headers: { "x-demo-key": KEY, ...(init.headers as Record<string, string>) }, cache: "no-store", signal: AbortSignal.timeout(6000) });
const heal = async (s: State) => (await ask("", { method: "PUT", body: JSON.stringify(s) })).ok;

async function pull(prev?: Mem): Promise<Mem> {
  const at = Date.now();
  if (!shared()) {
    const fs = await import("node:fs/promises");
    const raw = await fs.readFile(FILE, "utf8").catch(() => "");
    const s = raw ? (JSON.parse(raw) as State) : null;
    return { s: s?.v === SEED ? s : seed(), at };
  }
  for (let mine = prev; ; mine = undefined) {
    const r = await ask("", mine && { headers: { "x-mark": JSON.stringify(markOf(mine.s)) } });
    if (r.ok) return { s: (await r.json()) as State, at };
    if (mine && r.status === 304) return { s: mine.s, at };
    // pamięć wstała od nowa, a ja mam jeszcze kopię: oddaję ją
    if (mine && r.status === 409 && (await heal(mine.s))) return { s: mine.s, at };
    if (!mine) throw new Error(`demo: pamięć ${r.status}`);
  }
}

/** Kopia z telefonu właściciela wraca na stronę, o ile jest ważniejsza od tego, co strona ma teraz. */
export async function restore(s: State): Promise<boolean> {
  if (s.v !== SEED) return false;
  if (shared()) {
    if (!(await heal(s))) return false;
  } else {
    if (!better(markOf(s), markOf((await pull()).s))) return false;
    const fs = await import("node:fs/promises");
    await fs.writeFile(FILE, JSON.stringify(s));
  }
  G.__spabiDemo = { s, at: Date.now() };
  return true;
}

/** Odczyt: ta sama kopia przez chwilę, żeby jedno wejście na stronę nie pytało magazynu kilka razy. */
export async function readState(fresh = false): Promise<State> {
  const m = G.__spabiDemo;
  if (!fresh && m && Date.now() - m.at < 1500) return m.s;
  G.__spabiDemo = await pull(m);
  return G.__spabiDemo.s;
}


type Job = { change: (s: State) => unknown; ok: (v: unknown) => void; bad: (e: unknown) => void };
const jobs: Job[] = [];
let busy = false;

/**
 * Zapis bez kolizji: gdy ktoś zapisał w międzyczasie, bierzemy świeżą kopię i powtarzamy zmianę.
 * Zmiany, które przyszły razem, idą jednym zapisem: czat nie czeka na każdą z osobna.
 */
export function writeState<T>(change: (s: State) => T): Promise<T> {
  return new Promise<T>((ok, bad) => {
    jobs.push({ change, ok: ok as (v: unknown) => void, bad });
    if (!busy) void drain();
  });
}

async function drain() {
  busy = true;
  await Promise.resolve();
  while (jobs.length) {
    const now = jobs.splice(0);
    let last: unknown;
    let done = false;
    for (let i = 0; i < 6 && !done; i++) {
      try {
        const m = await pull(i < 2 ? G.__spabiDemo : undefined);
        const s = structuredClone(m.s);
        const out = now.map((j) => {
          try {
            return { v: j.change(s) };
          } catch (e) {
            return { e };
          }
        });
        s.rev = (s.rev ?? 0) + 1;
        s.tag = crypto.randomUUID();
        if (shared()) {
          const r = await ask("", { method: "PUT", body: JSON.stringify(s), headers: { "x-base": JSON.stringify(markOf(m.s)) } });
          if (!r.ok) throw new Error(`demo: zapis ${r.status}`);
        } else {
          const fs = await import("node:fs/promises");
          await fs.writeFile(FILE, JSON.stringify(s));
        }
        G.__spabiDemo = { s, at: Date.now() };
        done = true;
        now.forEach((j, k) => ("e" in out[k] ? j.bad(out[k].e) : j.ok(out[k].v)));
      } catch (e) {
        last = e;
        G.__spabiDemo = undefined;
        await new Promise((r) => setTimeout(r, 60 + Math.random() * 160 * (i + 1)));
      }
    }
    if (!done) {
      console.error("[demo] zapis", last);
      now.forEach((j) => j.bad(last));
    }
  }
  busy = false;
}

/** Zdjęcia dodane w demo. */
export async function putFile(key: string, body: ArrayBuffer | Uint8Array, contentType: string) {
  if (shared()) {
    await ask(`?file=${encodeURIComponent(key)}`, { method: "PUT", body: Buffer.from(body as ArrayBuffer), headers: { "content-type": contentType } });
    return;
  }
  const fs = await import("node:fs/promises");
  const f = `${FILE}.media/${key}`;
  await fs.mkdir(f.split("/").slice(0, -1).join("/"), { recursive: true });
  await fs.writeFile(f, Buffer.from(body as ArrayBuffer));
}

export async function getFile(key: string): Promise<{ body: BodyInit; type: string } | null> {
  const type = /\.png$/.test(key) ? "image/png" : /\.webp$/.test(key) ? "image/webp" : "image/jpeg";
  if (shared()) {
    const r = await ask(`?file=${encodeURIComponent(key)}`).catch(() => null);
    return r?.ok ? { body: await r.arrayBuffer(), type } : null;
  }
  const fs = await import("node:fs/promises");
  const b = await fs.readFile(`${FILE}.media/${key}`).catch(() => null);
  return b ? { body: new Uint8Array(b), type } : null;
}
