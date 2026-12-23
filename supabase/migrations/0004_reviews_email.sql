-- SpabiNext — email w recenzjach + auto-tlumaczenie (dodatkowa migracja)
-- Uruchom w Supabase SQL Editor po 0003_reviews.sql

alter table public.reviews add column if not exists email text;
alter table public.reviews add column if not exists lang text;

-- Ukryj email przed publicznym odczytem: tylko wybrane kolumny dla anon.
revoke select on public.reviews from anon, authenticated;
grant select (id, author, rating, body, photo_url, source, approved, created_at, lang)
  on public.reviews to anon, authenticated;

-- Pozwol anonimowo wstawic email + jezyk (polityka insert z 0003 nadal obowiazuje).
grant insert (author, rating, body, photo_url, source, approved, email, lang)
  on public.reviews to anon, authenticated;
