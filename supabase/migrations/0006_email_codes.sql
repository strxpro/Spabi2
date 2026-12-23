-- SpabiNext — kody weryfikacyjne e-mail (5-cyfrowe)
-- Uruchom w Supabase SQL Editor.
-- Dostęp tylko przez service_role (endpointy /api/verify/*) — brak polityk dla anon.

create table if not exists public.email_codes (
  id         bigint generated always as identity primary key,
  email      text not null,
  code       text not null,
  verified   boolean not null default false,
  expires_at timestamptz not null default (now() + interval '15 minutes'),
  created_at timestamptz not null default now()
);

alter table public.email_codes enable row level security;
-- (brak polityk = anon nie ma dostępu; service_role omija RLS)

create index if not exists email_codes_email_idx on public.email_codes (email);
