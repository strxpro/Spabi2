import "server-only";
import { MENU } from "@/lib/menuData";
import { samples } from "./samples";

/**
 * PAMIĘĆ WERSJI DEMO. Jeden plik JSON zamiast bazy: na Vercelu w prywatnym magazynie Blob,
 * na komputerze w pliku. Wersja demo nie dotyka prawdziwej bazy lokalu i nie widzi danych gości.
 */

export type Row = Record<string, unknown>;
export type State = { v?: number; seq: number; t: Record<string, Row[]> };
/** Podniesienie numeru zaczyna demo od nowa z aktualną kartą i przykładami. */
const SEED = 3;

const PATH = "demo/db.json";
const onBlob = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);
const FILE = process.env.DEMO_FILE || "/tmp/spabi-demo.json";

type Mem = { s: State; etag?: string; at: number };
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
  return { v: SEED, seq: id, t: { menu_categories: cats, menu_items: items, site_settings: settings, ...extra } };
}

/** Skompresowana odpowiedź niesie „słaby" znacznik W/"…", a zapis warunkowy przyjmuje tylko mocny. */
const strong = (e?: string) => e?.replace(/^W\//, "").replace(/-(gzip|br|zstd)(?="$)/, "");

async function pull(prev?: Mem): Promise<Mem> {
  if (onBlob()) {
    const { get } = await import("@vercel/blob");
    const r = await get(PATH, { access: "private", useCache: false, ifNoneMatch: prev?.etag });
    if (!r) return { s: seed(), at: Date.now() };
    if (r.statusCode === 304 && prev) return { ...prev, at: Date.now() };
    const s = JSON.parse(await new Response(r.stream).text()) as State;
    return { s: s.v === SEED ? s : seed(), etag: strong(r.blob.etag), at: Date.now() };
  }
  const fs = await import("node:fs/promises");
  const raw = await fs.readFile(FILE, "utf8").catch(() => "");
  const s = raw ? (JSON.parse(raw) as State) : null;
  return { s: s?.v === SEED ? s : seed(), at: Date.now() };
}

/** Odczyt: ta sama kopia przez chwilę, żeby jedno wejście na stronę nie pytało magazynu kilka razy. */
export async function readState(fresh = false): Promise<State> {
  const m = G.__spabiDemo;
  if (!fresh && m && Date.now() - m.at < 1500) return m.s;
  G.__spabiDemo = await pull(m);
  return G.__spabiDemo.s;
}

export const demoEtag = () => G.__spabiDemo?.etag;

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
        if (i > 1 && onBlob()) {
          // znacznik z pobrania nie pasuje: pytamy o niego wprost
          const { head } = await import("@vercel/blob");
          m.etag = strong((await head(PATH).catch(() => null))?.etag) ?? m.etag;
        }
        const s = structuredClone(m.s);
        const out = now.map((j) => {
          try {
            return { v: j.change(s) };
          } catch (e) {
            return { e };
          }
        });
        if (onBlob()) {
          const { put } = await import("@vercel/blob");
          const r = await put(PATH, JSON.stringify(s), { access: "private", allowOverwrite: Boolean(m.etag), ifMatch: m.etag, contentType: "application/json", cacheControlMaxAge: 60 });
          G.__spabiDemo = { s, etag: strong(r.etag), at: Date.now() };
        } else {
          const fs = await import("node:fs/promises");
          await fs.writeFile(FILE, JSON.stringify(s));
          G.__spabiDemo = { s, at: Date.now() };
        }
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
  if (onBlob()) {
    const { put } = await import("@vercel/blob");
    await put(`demo/media/${key}`, Buffer.from(body as ArrayBuffer), { access: "private", allowOverwrite: true, contentType });
    return;
  }
  const fs = await import("node:fs/promises");
  const f = `${FILE}.media/${key}`;
  await fs.mkdir(f.split("/").slice(0, -1).join("/"), { recursive: true });
  await fs.writeFile(f, Buffer.from(body as ArrayBuffer));
}

export async function getFile(key: string): Promise<{ body: BodyInit; type: string } | null> {
  const type = /\.png$/.test(key) ? "image/png" : /\.webp$/.test(key) ? "image/webp" : "image/jpeg";
  if (onBlob()) {
    const { get } = await import("@vercel/blob");
    const r = await get(`demo/media/${key}`, { access: "private" }).catch(() => null);
    return r?.statusCode === 200 ? { body: r.stream as unknown as BodyInit, type } : null;
  }
  const fs = await import("node:fs/promises");
  const b = await fs.readFile(`${FILE}.media/${key}`).catch(() => null);
  return b ? { body: new Uint8Array(b), type } : null;
}
