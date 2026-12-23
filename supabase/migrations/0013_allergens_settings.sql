-- ============================================================
-- SpabiNext — ALERGENY (menu_items.allergens) + USTAWIENIA STRONY
-- Uruchom w Supabase: SQL Editor → wklej CAŁOŚĆ → Run
-- ============================================================

-- Alergeny UE 1169/2011 jako numery 1–14 (NULL = wyliczane
-- automatycznie ze składników; tablica = ręczne nadpisanie w adminie).
alter table public.menu_items
  add column if not exists allergens smallint[];

-- Ustawienia strony (klucz → wartość JSON), np. włącznik „Ordina & Ritira".
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

-- Każdy może CZYTAĆ (strona sprawdza, czy zamówienia są włączone),
-- zapis wyłącznie service_role (panel admina).
drop policy if exists "settings public read" on public.site_settings;
create policy "settings public read" on public.site_settings
  for select to anon, authenticated using (true);

-- Domyślnie: zamówienia online WYŁĄCZONE (włączysz jednym guzikiem w adminie).
insert into public.site_settings (key, value)
  values ('ordering_enabled', 'false'::jsonb)
  on conflict (key) do nothing;
