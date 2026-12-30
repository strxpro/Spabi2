import "server-only";
import { MENU } from "@/lib/menuData";

/**
 * PAMIĘĆ WERSJI DEMO. Jeden plik JSON zamiast bazy: na Vercelu w prywatnym magazynie Blob,
 * na komputerze w pliku. Wersja demo nie dotyka prawdziwej bazy lokalu i nie widzi danych gości.
 */

export type Row = Record<string, unknown>;
export type State = { seq: number; t: Record<string, Row[]> };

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
  return { seq: id, t: { menu_categories: cats, menu_items: items, site_settings: settings } };
}

/** Skompresowana odpowiedź niesie „słaby" znacznik W/"…", a zapis warunkowy przyjmuje tylko mocny. */
const strong = (e?: string) => e?.replace(/^W\//, "").replace(/-(gzip|br|zstd)(?="$)/, "");

async function pull(prev?: Mem): Promise<Mem> {
  if (onBlob()) {
    const { get } = await import("@vercel/blob");
    const r = await get(PATH, { access: "private", useCache: false, ifNoneMatch: prev?.etag });
    if (!r) return { s: seed(), at: Date.now() };
    if (r.statusCode === 304 && prev) return { ...prev, at: Date.now() };
    return { s: JSON.parse(await new Response(r.stream).text()) as State, etag: strong(r.blob.etag), at: Date.now() };
  }
  const fs = await import("node:fs/promises");
  const raw = await fs.readFile(FILE, "utf8").catch(() => "");
  return { s: raw ? (JSON.parse(raw) as State) : seed(), at: Date.now() };
}

/** Odczyt: ta sama kopia przez chwilę, żeby jedno wejście na stronę nie pytało magazynu kilka razy. */
export async function readState(fresh = false): Promise<State> {
  const m = G.__spabiDemo;
  if (!fresh && m && Date.now() - m.at < 1500) return m.s;
  G.__spabiDemo = await pull(m);
  return G.__spabiDemo.s;
}

export const demoEtag = () => G.__spabiDemo?.etag;

let line: Promise<unknown> = Promise.resolve();

/** Zapis bez kolizji: gdy ktoś zapisał w międzyczasie, bierzemy świeżą kopię i powtarzamy zmianę. */
export function writeState<T>(change: (s: State) => T): Promise<T> {
  const job = line.then(async () => {
    let last: unknown;
    for (let i = 0; i < 6; i++) {
      const m = await pull(i < 2 ? G.__spabiDemo : undefined);
      if (i > 1 && onBlob()) {
        // znacznik z pobrania nie pasuje: pytamy o niego wprost
        const { head } = await import("@vercel/blob");
        m.etag = strong((await head(PATH).catch(() => null))?.etag) ?? m.etag;
      }
      const s = structuredClone(m.s);
      const out = change(s);
      try {
        if (onBlob()) {
          const { put } = await import("@vercel/blob");
          const r = await put(PATH, JSON.stringify(s), { access: "private", allowOverwrite: Boolean(m.etag), ifMatch: m.etag, contentType: "application/json", cacheControlMaxAge: 60 });
          G.__spabiDemo = { s, etag: strong(r.etag), at: Date.now() };
        } else {
          const fs = await import("node:fs/promises");
          await fs.writeFile(FILE, JSON.stringify(s));
          G.__spabiDemo = { s, at: Date.now() };
        }
        return out;
      } catch (e) {
        last = e;
        G.__spabiDemo = undefined;
        await new Promise((r) => setTimeout(r, 60 + Math.random() * 160 * (i + 1)));
      }
    }
    console.error("[demo] zapis", last);
    throw last;
  });
  line = job.catch(() => undefined);
  return job;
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
