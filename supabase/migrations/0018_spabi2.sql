-- Spabi Next 2: czat z gośćmi, newsletter, nowości i okazje, statystyki, logowanie z Telegrama.
-- Tylko DODAJE nowe rzeczy. Stara strona działa dalej bez zmian.
-- Uruchom raz: Supabase → SQL Editor → Run. Można powtarzać.

-- ── menu: oznaczenie „nowość" / „okazja" i cena przed obniżką ──
alter table public.menu_items add column if not exists tag text;
alter table public.menu_items add column if not exists old_price text;

-- ── czat gościa z asystentem ──
create table if not exists public.guest_chats (
  id          uuid primary key default gen_random_uuid(),
  token       text not null unique,              -- zna go tylko telefon gościa
  email       text,
  verified_at timestamptz,
  name        text,
  lang        text not null default 'it',
  country     text,
  device      text,
  msgs        integer not null default 0,         -- ile razy napisał gość
  unread      integer not null default 0,         -- nieprzeczytane przez lokal
  human       boolean not null default false,     -- true = odpowiada człowiek, AI milczy
  meta        jsonb,
  created_at  timestamptz not null default now(),
  last_at     timestamptz not null default now()
);
create index if not exists guest_chats_last_idx  on public.guest_chats (last_at desc);
create index if not exists guest_chats_email_idx on public.guest_chats (lower(email));

create table if not exists public.guest_chat_lines (
  id         bigint generated always as identity primary key,
  chat_id    uuid not null references public.guest_chats(id) on delete cascade,
  role       text not null check (role in ('user','assistant','owner')),
  body       text not null,
  section    text,
  created_at timestamptz not null default now()
);
create index if not exists guest_chat_lines_chat_idx on public.guest_chat_lines (chat_id, id);

-- ── newsletter ──
create table if not exists public.subscribers (
  id          uuid primary key default gen_random_uuid(),
  email       text not null unique,
  lang        text not null default 'it',
  topics      text[] not null default '{}',
  token       text not null unique,              -- link „zmień albo wypisz się" w e-mailu
  verified_at timestamptz,
  unsub_at    timestamptz,
  created_at  timestamptz not null default now()
);

-- ── co strona wysłała (podgląd w panelu) ──
create table if not exists public.outbox (
  id         bigint generated always as identity primary key,
  kind       text not null,
  to_email   text,
  subject    text,
  html       text,
  status     text not null default 'sent',
  created_at timestamptz not null default now()
);

-- ── liczniki bez danych osobowych: dzień + nazwa zdarzenia ──
create table if not exists public.site_counters (
  day date not null,
  key text not null,
  n   integer not null default 0,
  primary key (day, key)
);
create or replace function public.bump_counters(keys text[]) returns void
language sql security definer set search_path = public as $$
  insert into public.site_counters (day, key, n)
  select (now() at time zone 'Europe/Rome')::date, k, count(*) from unnest(keys) k group by k
  on conflict (day, key) do update set n = public.site_counters.n + excluded.n;
$$;
revoke execute on function public.bump_counters(text[]) from public, anon, authenticated;

-- ── jednorazowe wejście do panelu z Telegrama ──
create table if not exists public.admin_links (
  token      text primary key,
  expires_at timestamptz not null,
  used_at    timestamptz,
  created_at timestamptz not null default now()
);

-- ── notatki o gościach (panel ich używał, ale w plikach brakowało tabeli) ──
create table if not exists public.guest_notes (
  guest_key  text primary key,
  note       text not null default '',
  updated_at timestamptz not null default now()
);
alter table public.guest_notes enable row level security;

-- Wszystko powyżej czyta i zapisuje wyłącznie serwer strony (service_role).
alter table public.guest_chats      enable row level security;
alter table public.guest_chat_lines enable row level security;
alter table public.subscribers      enable row level security;
alter table public.outbox           enable row level security;
alter table public.site_counters    enable row level security;
alter table public.admin_links      enable row level security;
