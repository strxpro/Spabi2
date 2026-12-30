import "server-only";
import { putFile, readState, writeState, type Row, type State } from "./store";

/**
 * Tyle PostgREST-a, ile potrzebuje strona: supabase-js działa na demo bez żadnej zmiany w reszcie kodu.
 * Filtry, sortowanie, limit, licznik, insert / upsert / update / delete i wysyłka zdjęć.
 */

const KEY: Record<string, string> = { site_settings: "key", menu_categories: "id", bot_admins: "chat_id", admin_links: "token" };
const UNIQUE: Record<string, string> = { conversations: "email", subscribers: "email", guest_notes: "guest_key", orders: "code" };
const UUID = new Set(["orders", "guest_chats", "subscribers"]);
const TEXT_ID = new Set(["site_settings", "menu_categories", "bot_admins", "admin_links", "site_counters"]);
const now = () => new Date().toISOString();
const DEFAULTS: Record<string, () => Row> = {
  menu_items: () => ({ hidden: false, sort: 0, ing: null, note: null, slug: null, allergens: null, photo_url: null, tag: null, old_price: null, updated_at: now() }),
  menu_categories: () => ({ kicker: null, footnote: null, sort: 0 }),
  site_settings: () => ({ updated_at: now() }),
  messages: () => ({ name: null, email: null, phone: null, read: false }),
  conversations: () => ({ unread: 0, lang: "en", customer_name: null, code: null, last_message_at: now() }),
  chat_messages: () => ({ read: false }),
  email_codes: () => ({ verified: false, expires_at: new Date(Date.now() + 15 * 60_000).toISOString() }),
  bot_messages: () => ({ meta: null }),
  orders: () => ({ status: "pending", items: [], wants_time: false, review_asked: false }),
  reviews: () => ({ approved: true, thanked: false, notified: false, source: "site" }),
  guest_chats: () => ({ email: null, verified_at: null, name: null, msgs: 0, unread: 0, last_at: now(), human: false, meta: null }),
  guest_chat_lines: () => ({ section: null }),
  subscribers: () => ({ topics: [], verified_at: null, unsub_at: null }),
  outbox: () => ({ status: "sent" }),
  admin_links: () => ({ used_at: null }),
};

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(body === undefined ? null : JSON.stringify(body), { status, headers: { "content-type": "application/json", ...headers } });

const unquote = (s: string) => (s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1).replace(/\\"/g, '"') : s);
const cmp = (a: unknown, b: string) => {
  if (typeof a === "number") return a - Number(b);
  const x = String(a);
  if (/^\d{4}-\d\d-\d\dT/.test(x) && /^\d{4}-\d\d-\d\d/.test(b)) return Date.parse(x) - Date.parse(b);
  return x < b ? -1 : x > b ? 1 : 0;
};

function test(v: unknown, expr: string): boolean {
  if (expr.startsWith("not.")) return !test(v, expr.slice(4));
  const i = expr.indexOf(".");
  const op = expr.slice(0, i);
  const arg = expr.slice(i + 1);
  if (op === "is") return arg === "null" ? v === null || v === undefined : String(v) === arg;
  if (v === null || v === undefined) return false;
  if (op === "eq") return String(v) === unquote(arg);
  if (op === "neq") return String(v) !== unquote(arg);
  if (op === "gt") return cmp(v, arg) > 0;
  if (op === "gte") return cmp(v, arg) >= 0;
  if (op === "lt") return cmp(v, arg) < 0;
  if (op === "lte") return cmp(v, arg) <= 0;
  if (op === "in") return (arg.slice(1, -1).match(/"(?:[^"\\]|\\.)*"|[^,]+/g) ?? []).map(unquote).includes(String(v));
  if (op === "like" || op === "ilike") {
    const re = new RegExp(`^${unquote(arg).replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/[%*]/g, ".*").replace(/_/g, ".")}$`, op === "ilike" ? "i" : "");
    return re.test(String(v));
  }
  if (op === "cs") return Array.isArray(v) && arg.slice(1, -1).split(",").map(unquote).every((x) => v.map(String).includes(x));
  return true;
}

const RESERVED = new Set(["select", "order", "limit", "offset", "on_conflict", "columns"]);
function pick(rows: Row[], q: URLSearchParams): Row[] {
  const conds = [...q].filter(([k]) => !RESERVED.has(k));
  return rows.filter((r) =>
    conds.every(([k, v]) => {
      if (k === "or") return v.slice(1, -1).split(/,(?![^(]*\))/).some((c) => { const d = c.indexOf("."); return test(r[c.slice(0, d)], c.slice(d + 1)); });
      return test(r[k], v);
    })
  );
}

function shape(rows: Row[], q: URLSearchParams): Row[] {
  let out = rows;
  const order = q.get("order");
  if (order) {
    const by = order.split(",").map((o) => o.split("."));
    out = [...out].sort((a, b) => {
      for (const [k, d] of by) {
        const x = a[k];
        const y = b[k];
        if (x === y) continue;
        if (x === null || x === undefined) return d === "desc" ? -1 : 1;
        if (y === null || y === undefined) return d === "desc" ? 1 : -1;
        const c = typeof x === "number" && typeof y === "number" ? x - y : String(x) < String(y) ? -1 : 1;
        return d === "desc" ? -c : c;
      }
      return 0;
    });
  }
  const off = Number(q.get("offset") ?? 0);
  const lim = q.get("limit");
  out = out.slice(off, lim ? off + Number(lim) : undefined);
  const sel = q.get("select");
  if (sel && sel !== "*") {
    const f = sel.split(",").map((s) => s.trim());
    if (!f.includes("*")) out = out.map((r) => Object.fromEntries(f.map((k) => [k, r[k] ?? null])));
  }
  return out;
}

function insert(s: State, table: string, body: Row[], q: URLSearchParams, merge: boolean, ignore: boolean): Row[] | "conflict" {
  const T = (s.t[table] ??= []);
  const keys = (q.get("on_conflict") || KEY[table] || UNIQUE[table] || "id").split(",");
  const out: Row[] = [];
  for (const raw of body) {
    const same = keys.every((k) => raw[k] !== undefined) ? T.find((r) => keys.every((k) => String(r[k]) === String(raw[k]))) : undefined;
    if (same) {
      if (ignore) continue;
      if (!merge) return "conflict";
      Object.assign(same, raw);
      out.push(same);
      continue;
    }
    const row: Row = { ...(TEXT_ID.has(table) ? {} : { id: UUID.has(table) ? crypto.randomUUID() : ++s.seq }), ...(table === "site_settings" || table === "menu_categories" || table === "menu_items" ? {} : { created_at: now() }), ...DEFAULTS[table]?.(), ...raw };
    T.push(row);
    out.push(row);
  }
  // demo nie rośnie bez końca
  const cap = table === "outbox" ? 60 : 4000;
  if (T.length > cap) s.t[table] = T.slice(-Math.round(cap * 0.75));
  return out;
}

export async function demoFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const url = new URL(typeof input === "string" || input instanceof URL ? input : input.url);
  const method = (init?.method ?? "GET").toUpperCase();
  const h = new Headers(init?.headers);

  const media = url.pathname.match(/^\/storage\/v1\/object\/media\/(.+)$/);
  if (media) {
    const b = init?.body;
    const file = b instanceof FormData ? [...b.values()].find((x): x is File => x instanceof File) : null;
    const buf = file ? await file.arrayBuffer() : await new Response(b as BodyInit).arrayBuffer();
    await putFile(decodeURIComponent(media[1]), buf, h.get("content-type") ?? "image/jpeg");
    return json({ Key: media[1], path: media[1], Id: media[1] });
  }

  const table = url.pathname.match(/^\/rest\/v1\/(\w+)$/)?.[1];
  if (!table) return json({ message: "demo: brak tej funkcji", code: "PGRST202" }, 404);
  const q = url.searchParams;
  const prefer = h.get("prefer") ?? "";
  const back = prefer.includes("return=representation");
  const one = (h.get("accept") ?? "").includes("pgrst.object");
  const give = (rows: Row[], status: number, total = rows.length) => {
    if (one) return rows.length === 1 ? json(rows[0], status) : json({ code: "PGRST116", message: "no rows", details: `${rows.length} rows` }, 406);
    return json(method === "HEAD" ? undefined : rows, status, { "content-range": `0-${Math.max(0, rows.length - 1)}/${total}` });
  };

  if (method === "GET" || method === "HEAD") {
    const s = await readState();
    const all = pick(s.t[table] ?? [], q);
    return give(shape(all, q), 200, all.length);
  }
  const body = init?.body ? (JSON.parse(String(init.body)) as Row | Row[]) : [];
  /** Zmiana właściciela (karta, treści, ustawienia), a nie ruch gości: to jej kopia jest najcenniejsza. */
  const own = /^(menu_items|menu_categories|site_settings)$/.test(table) && ![body].flat().some((r) => r.key === "report_last");
  const change = <T,>(f: (s: State) => T) => writeState((s) => {
    if (own) s.own = (s.own ?? 0) + 1;
    return f(s);
  });
  if (method === "POST") {
    const r = await change((s) => structuredClone(insert(s, table, [body].flat(), q, prefer.includes("merge-duplicates"), prefer.includes("ignore-duplicates"))));
    if (r === "conflict") return json({ code: "23505", message: "duplicate key value" }, 409);
    return back ? give(shape(r, q), 201) : json(undefined, 201);
  }
  if (method === "PATCH") {
    const r = await change((s) => structuredClone(pick(s.t[table] ?? [], q).map((x) => Object.assign(x, body))));
    return back ? give(shape(r, q), 200) : json(undefined, 204);
  }
  if (method === "DELETE") {
    const r = await change((s) => {
      const gone = pick(s.t[table] ?? [], q);
      s.t[table] = (s.t[table] ?? []).filter((x) => !gone.includes(x));
      return structuredClone(gone);
    });
    return back ? give(shape(r, q), 200) : json(undefined, 204);
  }
  return json({ message: "demo: metoda" }, 405);
}
