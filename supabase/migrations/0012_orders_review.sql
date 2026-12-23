-- 0012_orders_review.sql
-- Znacznik czasu odbioru + flaga „poproszono o opinię" (mail z gwiazdkami po 30 min).
-- Uruchom w Supabase → SQL Editor. Bezpieczne do ponownego uruchomienia.

alter table public.orders add column if not exists done_at      timestamptz;
alter table public.orders add column if not exists review_asked boolean not null default false;
