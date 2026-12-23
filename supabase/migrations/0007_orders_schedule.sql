-- SpabiNext — rezerwacja na godzinę + zaplanowane powiadomienie kuchni
-- Uruchom w Supabase SQL Editor po 0005_orders_lang.sql

-- godzina odbioru wybrana przez klienta (NULL = „od razu")
alter table public.orders add column if not exists pickup_at   timestamptz;
-- moment, w którym kuchnia ma dostać powiadomienie (pickup_at - czas przygotowania)
alter table public.orders add column if not exists notify_at   timestamptz;
-- uwagi klienta przetłumaczone na włoski (dla kuchni)
alter table public.orders add column if not exists note_it     text;
-- czy klient wybrał konkretną godzinę
alter table public.orders add column if not exists wants_time  boolean not null default false;

-- rozszerzenie dozwolonych statusów o 'scheduled' (zamówienie z przyszłą godziną)
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending','preparing','ready','done','cancelled','scheduled'));

-- indeks pod „strażnika czasu" w Make (co X min sprawdza, co wysłać)
create index if not exists orders_notify_idx on public.orders (status, notify_at);
