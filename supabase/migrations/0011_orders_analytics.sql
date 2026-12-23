-- 0011_orders_analytics.sql
-- Dodatkowe dane o kliencie przy zamówieniu (pokazywane w panelu admina):
-- urządzenie, źródło wejścia, czas spędzony na stronie, user-agent.
-- Uruchom w Supabase → SQL Editor. Bezpieczne do ponownego uruchomienia.

alter table public.orders add column if not exists device          text;
alter table public.orders add column if not exists source          text;
alter table public.orders add column if not exists seconds_on_site integer;
alter table public.orders add column if not exists user_agent      text;
