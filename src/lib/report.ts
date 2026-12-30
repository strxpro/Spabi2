import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/** RIEPILOGO: co przyszło danego dnia. Kiedy i z czym, ustawia panel albo rozmowa z botem. */

export const PARTS = { visits: "Visite", dishes: "Piatti più aperti", chats: "Chat con gli ospiti", messages: "Messaggi", orders: "Ordini", news: "Newsletter" } as const;
export type Part = keyof typeof PARTS;
export type ReportCfg = { on: boolean; days: number[]; time: string; parts: Part[] };
export const ALL_PARTS = Object.keys(PARTS) as Part[];
const DAYS = ["dom", "lun", "mar", "mer", "gio", "ven", "sab"];

export function cleanReport(v: unknown): ReportCfg {
  const r = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const days = [...new Set((Array.isArray(r.days) ? r.days : [0, 1, 2, 3, 4, 5, 6]).map(Number).filter((d) => d >= 0 && d <= 6))].sort();
  const m = String(r.time ?? "").match(/^(\d{1,2})[:.](\d{2})$/);
  const parts = (Array.isArray(r.parts) ? r.parts : ALL_PARTS).filter((p): p is Part => typeof p === "string" && p in PARTS);
  return { on: r.on !== false, days: days.length ? days : [0, 1, 2, 3, 4, 5, 6], time: m && +m[1] < 24 && +m[2] < 60 ? `${m[1].padStart(2, "0")}:${m[2]}` : "21:45", parts: parts.length ? parts : ALL_PARTS };
}
export async function readReport(db: SupabaseClient): Promise<ReportCfg> {
  const { data } = await db.from("site_settings").select("key,value").in("key", ["report", "reports_enabled"]);
  const m = new Map((data ?? []).map((r) => [r.key as string, r.value as unknown]));
  const cfg = cleanReport(m.get("report"));
  // stary przełącznik (także z klawiatury bota) nadal wyłącza raport
  return { ...cfg, on: cfg.on && m.get("reports_enabled") !== false };
}
export const summary = (c: ReportCfg) =>
  c.on ? `${c.days.length === 7 ? "ogni giorno" : c.days.map((d) => DAYS[d]).join(", ")} alle ${c.time}, ${c.parts.map((p) => PARTS[p].toLowerCase()).join(", ")}` : "spento";

/** Doba w Rzymie: lokal jest na Sardynii, a serwer liczy w UTC. */
export function dayRange(day?: string) {
  const base = day && /^\d{4}-\d{2}-\d{2}$/.test(day) ? new Date(`${day}T12:00:00Z`) : new Date();
  const ymd = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(base);
  const offset = new Date(`${ymd}T12:00:00Z`).toLocaleString("en-US", { timeZone: "Europe/Rome", timeZoneName: "shortOffset" }).match(/GMT([+-]\d+)/)?.[1] ?? "+1";
  const h = String(Math.abs(Number(offset))).padStart(2, "0");
  const sign = Number(offset) >= 0 ? "+" : "-";
  return { ymd, from: `${ymd}T00:00:00${sign}${h}:00`, to: `${ymd}T23:59:59${sign}${h}:00` };
}
export const romeDay = (ago = 0) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date(Date.now() - ago * 86_400_000));

export type OrderRow = { code: string; status: string; customer_name: string | null; items: { name: string; qty: number; price?: string | null }[] | null; created_at: string; pickup_at: string | null };
export const orderTotal = (o: Pick<OrderRow, "items">) =>
  (o.items ?? []).reduce((s, l) => s + (Number(String(l.price ?? "0").replace(/[^\d,.]/g, "").replace(",", ".")) || 0) * (l.qty || 1), 0);

const e = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export async function buildReport(db: SupabaseClient, day?: string, parts: Part[] = ALL_PARTS): Promise<string> {
  const { ymd, from, to } = dayRange(day);
  const want = (p: Part) => parts.includes(p);
  const [counters, orders, msgs, chats, subs] = await Promise.all([
    db.from("site_counters").select("key,n").eq("day", ymd),
    db.from("orders").select("code,status,customer_name,items,created_at,pickup_at").gte("created_at", from).lte("created_at", to),
    db.from("messages").select("id").gte("created_at", from).lte("created_at", to),
    db.from("guest_chats").select("id,email,unread").gte("last_at", from).lte("last_at", to),
    db.from("subscribers").select("id").is("unsub_at", null),
  ]);
  const n = new Map(((counters.data ?? []) as { key: string; n: number }[]).map((r) => [r.key, Number(r.n)]));
  const dishes = [...n].filter(([k]) => k.startsWith("dish:")).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const ok = ((orders.data ?? []) as OrderRow[]).filter((o) => o.status !== "cancelled");
  const cs = (chats.data ?? []) as { email: string | null; unread: number }[];
  const out = [`<b>Riepilogo del ${ymd.split("-").reverse().join(".")}</b>`, ""];
  if (want("visits")) out.push(`👀 Visite: <b>${n.get("view") ?? 0}</b>`);
  if (want("dishes") && dishes.length) out.push(`🍕 Più aperti: ${dishes.map(([k, q]) => `${e(k.slice(5))} ×${q}`).join(", ")}`);
  if (want("chats")) out.push(`💬 Chat: <b>${cs.length}</b>${cs.filter((c) => c.email).length ? `, con e-mail ${cs.filter((c) => c.email).length}` : ""}`);
  if (want("messages")) out.push(`💌 Messaggi: <b>${(msgs.data ?? []).length}</b>`);
  if (want("orders")) out.push(`🧾 Ordini online: <b>${ok.length}</b>${ok.length ? `, € ${ok.reduce((s, o) => s + orderTotal(o), 0).toFixed(2).replace(".", ",")}` : ""}`);
  if (want("news")) out.push(`✉️ Newsletter: <b>+${n.get("news:on") ?? 0}</b>, iscritti ${(subs.data ?? []).length}`);
  return out.join("\n");
}
