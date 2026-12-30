import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Locale } from "@/i18n/config";
import { translateAll } from "./contentStore";
import { euroPrice } from "./currency";
import { dishPhoto } from "./dishPhotos";
import { langOf } from "./guest/core";
import { newsMail, sendMail, type Topic } from "./mail";
import type { MenuItem } from "./menuData";

/** Wysyłka do zapisanych: tylko potwierdzone adresy, tylko wybrany temat, każdy w swoim języku. */
export type NewsIn = { title: string; text: string; topic: Topic; dishId?: number };
type Sub = { email: string; lang: string; topics: string[]; token: string };

export async function sendNews(db: SupabaseClient, origin: string, n: NewsIn): Promise<{ sent: number; error?: string }> {
  if (!n.title.trim() || !n.text.trim()) return { sent: 0, error: "servono titolo e testo" };
  const { data, error } = await db.from("subscribers").select("email,lang,topics,token").not("verified_at", "is", null).is("unsub_at", null).limit(1000);
  if (error) return { sent: 0, error: error.message };
  const to = ((data ?? []) as Sub[]).filter((s) => (s.topics ?? []).includes(n.topic));
  if (!to.length) return { sent: 0, error: "nessun iscritto per questo argomento" };
  let dish: { photo: string | null; price?: string; oldPrice?: string } = { photo: null };
  if (n.dishId) {
    const { data: d } = await db.from("menu_items").select("*").eq("id", n.dishId).limit(1);
    const it = d?.[0] as { name: string; category_id: string; price: string | null; photo_url: string | null; tag?: string | null; old_price?: string | null } | undefined;
    if (it) dish = { photo: dishPhoto({ name: it.name, photo: it.photo_url ?? undefined } as MenuItem, it.category_id)?.src ?? null, price: it.price ? euroPrice(it.price) : undefined, oldPrice: it.tag === "offer" && it.old_price ? euroPrice(it.old_price) : undefined };
  }
  const [title, text] = await Promise.all([translateAll(n.title.trim().slice(0, 120), "it"), translateAll(n.text.trim().slice(0, 1500), "it")]);
  let sent = 0;
  for (let i = 0; i < to.length; i += 8) {
    const done = await Promise.all(
      to.slice(i, i + 8).map((s) => {
        const l: Locale = langOf(s.lang);
        return sendMail(db, s.email, newsMail(origin, l, { title: title[l] ?? n.title, text: text[l] ?? n.text, ...dish }, s.token), i > 0);
      })
    );
    sent += done.filter(Boolean).length;
  }
  return { sent };
}
