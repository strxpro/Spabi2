-- 0010_blocked_guests.sql
-- Lista zablokowanych gości (czarna lista) dla panelu admina.
-- Gość identyfikowany po e-mailu i/lub telefonie.

create table if not exists public.blocked_guests (
  id          bigint generated always as identity primary key,
  email       text,
  phone       text,
  name        text,
  reason      text,
  created_at  timestamptz not null default now()
);

-- szybkie sprawdzanie po e-mailu / telefonie
create unique index if not exists blocked_guests_email_uidx
  on public.blocked_guests (lower(email)) where email is not null;
create unique index if not exists blocked_guests_phone_uidx
  on public.blocked_guests (phone) where phone is not null;

-- RLS: dostęp tylko przez service_role (panel admina). Brak polityk = brak dostępu dla anon.
alter table public.blocked_guests enable row level security;
