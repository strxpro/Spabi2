-- ============================================================
-- SpabiNext — ASYSTENT AI NA TELEGRAMIE + zmiany na żywo na stronie
-- Uruchom w Supabase: SQL Editor → wklej CAŁOŚĆ → Run
-- Bezpieczne do ponownego uruchomienia (idempotentne).
-- Wymaga wcześniejszych migracji 0002 (menu), 0013 (site_settings).
-- ============================================================

-- 1) MENU: zdjęcie dania + ukrywanie dania bez kasowania ------------------
alter table public.menu_items add column if not exists photo_url text;
alter table public.menu_items add column if not exists hidden boolean not null default false;

-- 2) NOWE PRZEŁĄCZNIKI (site_settings) ----------------------------------
--  reservations_enabled — zakładka „Zarezerwuj stolik" na stronie
--  reports_enabled      — wieczorny raport dnia wysyłany przez bota
--  notifications_enabled— powiadomienia bota (nowe wiadomości, stoliki)
insert into public.site_settings (key, value) values ('reservations_enabled', 'true'::jsonb)  on conflict (key) do nothing;
insert into public.site_settings (key, value) values ('reports_enabled', 'true'::jsonb)       on conflict (key) do nothing;
insert into public.site_settings (key, value) values ('notifications_enabled', 'true'::jsonb) on conflict (key) do nothing;

-- 3) ODBLOKOWANIE STRONY — bramka „strona w budowie" wyłączona.
--    (Włączysz ją z powrotem w /strx albo pisząc do bota „chiudi il sito".)
update public.site_settings set value = 'false'::jsonb, updated_at = now() where key = 'construction_gate';

-- 4) PAMIĘĆ CZATU BOTA ---------------------------------------------------
-- Cała rozmowa z botem (każda wiadomość, również odpowiedzi AI i wyniki
-- narzędzi) — bot pamięta kontekst między wiadomościami i po restarcie.
create table if not exists public.bot_messages (
  id         bigint generated always as identity primary key,
  chat_id    bigint not null,
  role       text   not null check (role in ('user','assistant','tool')),
  content    text   not null,
  meta       jsonb,                 -- np. tool_calls / tool_call_id / file_id zdjęcia
  created_at timestamptz not null default now()
);
create index if not exists bot_messages_chat_idx on public.bot_messages (chat_id, id desc);

-- Trwałe notatki („ricorda che…") — fakty, które bot ma zawsze pod ręką.
create table if not exists public.bot_memory (
  id         bigint generated always as identity primary key,
  note       text not null,
  created_at timestamptz not null default now()
);

-- Ostatnie zdjęcie wysłane botowi (żeby „usa questa foto per la Diavola"
-- zadziałało też w KOLEJNEJ wiadomości).
create table if not exists public.bot_uploads (
  id         bigint generated always as identity primary key,
  chat_id    bigint not null,
  url        text not null,
  created_at timestamptz not null default now()
);

-- Czaty sparowane z botem („/login <hasło admina>" w prywatnej rozmowie).
create table if not exists public.bot_admins (
  chat_id    bigint primary key,
  name       text,
  created_at timestamptz not null default now()
);

-- Opinie: znacznik „bot już o tej opinii powiadomił" (bez duplikatów).
alter table public.reviews add column if not exists notified boolean not null default false;

-- Tylko service_role (serwer) — brak polityk dla anon = brak dostępu z przeglądarki.
alter table public.bot_messages enable row level security;
alter table public.bot_memory   enable row level security;
alter table public.bot_uploads  enable row level security;
alter table public.bot_admins   enable row level security;

-- 5) ZDJĘCIA z Telegrama → publiczny bucket „media" -----------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists media_public_read on storage.objects;
create policy media_public_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'media');
-- (zapis tylko kluczem service_role — bez polityki insert dla anon)

-- 6) ZMIANY NA ŻYWO — strona słucha tych tabel przez Supabase Realtime
--    i odświeża menu / przełączniki / opinie bez przeładowania strony.
do $$
declare t text;
begin
  foreach t in array array['menu_items','menu_categories','site_settings','reviews'] loop
    begin
      execute format('alter publication supabase_realtime add table public.%I', t);
    exception when duplicate_object then null;
    end;
  end loop;
end $$;
