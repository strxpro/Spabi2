import { adminClient, isAuthorized } from "@/lib/adminServer";

/**
 * Ospiti (goście) dla panelu admina — z pełną „kartą klienta".
 *
 * GET  /api/admin/guests  (nagłówek x-admin-secret)
 *   → { ok, guests: [...], blocked: [...] }
 *   Agreguje osoby z tabeli `orders` (po e-mailu, a jeśli brak — po telefonie).
 *   Każdy gość dostaje statystyki: wydatki, średni paragon, ulubiona pozycja,
 *   pierwsza/ostatnia wizyta, anulowane — oraz notatkę z `guest_notes`.
 *
 * POST /api/admin/guests
 *   { action: "block" | "unblock", email?, phone?, name?, reason?, id? }
 *   { action: "note", key, note }   ← notatka o gościu (upsert)
 */

export const dynamic = "force-dynamic";

type OrderLine = { name: string; qty: number; price?: string | null };
type Row = {
  customer_name: string | null;
  phone: string | null;
  email: string | null;
  created_at: string;
  lang: string | null;
  status: string | null;
  items: OrderLine[] | null;
};
type Guest = {
  key: string;
  email: string | null;
  phone: string | null;
  name: string | null;
  orders: number;
  lastAt: string;
  firstAt: string;
  lang: string | null;
  blocked: boolean;
  spend: number;
  avg: number;
  cancelled: number;
  favorite: string | null;
  note: string;
};

/** Ceny w bazie to stringi typu „9,50". */
function parsePrice(p?: string | null): number {
  if (!p) return 0;
  const n = Number(String(p).replace(/[^0-9,.]/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
}
type Blocked = { id: number; email: string | null; phone: string | null; name: string | null; reason: string | null; created_at: string };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const secret = searchParams.get("secret") ?? request.headers.get("x-admin-secret");
  if (!isAuthorized(secret)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const { data: orders, error } = await db
    .from("orders")
    .select("customer_name, phone, email, created_at, lang, status, items")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });

  const { data: blockedRows } = await db
    .from("blocked_guests")
    .select("id, email, phone, name, reason, created_at")
    .order("created_at", { ascending: false });
  const blocked = (blockedRows ?? []) as Blocked[];
  const blockedEmails = new Set(blocked.filter((b) => b.email).map((b) => b.email!.toLowerCase()));
  const blockedPhones = new Set(blocked.filter((b) => b.phone).map((b) => b.phone!));

  // notatki o gościach (guest_key = email/telefon)
  const { data: noteRows } = await db.from("guest_notes").select("guest_key, note");
  const notes = new Map<string, string>(
    ((noteRows ?? []) as { guest_key: string; note: string }[]).map((n) => [n.guest_key, n.note])
  );

  // agregacja gości + statystyki „karty klienta"
  const map = new Map<string, Guest>();
  const favCount = new Map<string, Map<string, number>>(); // key → (pozycja → szt.)
  for (const r of (orders ?? []) as Row[]) {
    const email = r.email?.trim() || null;
    const phone = r.phone?.trim() || null;
    const key = (email?.toLowerCase() || phone || "").trim();
    if (!key) continue;
    const cancelled = r.status === "cancelled";
    const orderTotal = cancelled
      ? 0
      : (r.items ?? []).reduce((s, l) => s + parsePrice(l.price) * (l.qty || 1), 0);

    let g = map.get(key);
    if (!g) {
      g = {
        key,
        email,
        phone,
        name: r.customer_name ?? null,
        orders: 0,
        lastAt: r.created_at,
        firstAt: r.created_at,
        lang: r.lang ?? null,
        blocked:
          (email ? blockedEmails.has(email.toLowerCase()) : false) || (phone ? blockedPhones.has(phone) : false),
        spend: 0,
        avg: 0,
        cancelled: 0,
        favorite: null,
        note: notes.get(key) ?? "",
      };
      map.set(key, g);
      favCount.set(key, new Map());
    }
    g.orders += 1;
    if (cancelled) g.cancelled += 1;
    g.spend += orderTotal;
    if (r.created_at < g.firstAt) g.firstAt = r.created_at;
    if (!g.name && r.customer_name) g.name = r.customer_name;
    if (!g.phone && phone) g.phone = phone;
    if (!g.email && email) g.email = email;
    if (!cancelled) {
      const fc = favCount.get(key)!;
      for (const l of r.items ?? []) fc.set(l.name, (fc.get(l.name) ?? 0) + (l.qty || 1));
    }
  }
  for (const [key, g] of map) {
    const done = g.orders - g.cancelled;
    g.avg = done > 0 ? g.spend / done : 0;
    let best: string | null = null;
    let bestN = 0;
    for (const [name, n] of favCount.get(key) ?? []) {
      if (n > bestN) {
        best = name;
        bestN = n;
      }
    }
    g.favorite = best;
  }

  const guests = Array.from(map.values()).sort((a, b) => +new Date(b.lastAt) - +new Date(a.lastAt));
  return Response.json({ ok: true, guests, blocked });
}

export async function POST(request: Request) {
  const secret = request.headers.get("x-admin-secret");
  let body: {
    action?: string;
    email?: string;
    phone?: string;
    name?: string;
    reason?: string;
    id?: number;
    key?: string;
    note?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON" }, { status: 400 });
  }
  if (!isAuthorized(secret)) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });

  const db = adminClient();
  if (!db) return Response.json({ ok: false, error: "no-service-key" }, { status: 500 });

  const email = body.email?.trim() || null;
  const phone = body.phone?.trim() || null;

  if (body.action === "block") {
    if (!email && !phone) return Response.json({ ok: false, error: "email o telefono richiesti" }, { status: 400 });
    const { error } = await db
      .from("blocked_guests")
      .insert({ email, phone, name: body.name?.trim() || null, reason: body.reason?.trim() || null });
    if (error && !/duplicate|unique/i.test(error.message)) {
      return Response.json({ ok: false, error: error.message }, { status: 500 });
    }
    return Response.json({ ok: true });
  }

  if (body.action === "unblock") {
    let q = db.from("blocked_guests").delete();
    if (body.id) q = q.eq("id", body.id);
    else if (email) q = q.ilike("email", email);
    else if (phone) q = q.eq("phone", phone);
    else return Response.json({ ok: false, error: "id, email o telefono richiesti" }, { status: 400 });
    const { error } = await q;
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  // notatka o gościu (upsert po guest_key)
  if (body.action === "note") {
    const key = body.key?.trim().toLowerCase();
    if (!key) return Response.json({ ok: false, error: "key richiesta" }, { status: 400 });
    const note = String(body.note ?? "").slice(0, 1000);
    const { error } = await db
      .from("guest_notes")
      .upsert({ guest_key: key, note, updated_at: new Date().toISOString() }, { onConflict: "guest_key" });
    if (error) return Response.json({ ok: false, error: error.message }, { status: 500 });
    return Response.json({ ok: true });
  }

  return Response.json({ ok: false, error: "azione sconosciuta" }, { status: 400 });
}
