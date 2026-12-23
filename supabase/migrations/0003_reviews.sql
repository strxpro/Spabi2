-- SpabiNext — recenzje / komentarze (projekt gesncepevspjjmvntxlu)
-- Uruchom w Supabase: SQL Editor -> wklej cala zawartosc -> Run
-- Migracja IDEMPOTENTNA: mozna uruchomic ponownie bez bledow.

create table if not exists public.reviews (
  id bigint generated always as identity primary key,
  author text not null,
  rating int not null default 5 check (rating between 1 and 5),
  body text not null,
  photo_url text,
  source text not null default 'local' check (source in ('local','google')),
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.reviews enable row level security;

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews
  for select to anon, authenticated using (approved = true);

drop policy if exists reviews_public_insert on public.reviews;
create policy reviews_public_insert on public.reviews
  for insert to anon, authenticated with check (
    source = 'local'
    and approved = true
    and char_length(author) between 1 and 60
    and char_length(body) between 1 and 1000
    and rating between 1 and 5
  );

insert into storage.buckets (id, name, public)
values ('reviews', 'reviews', true)
on conflict (id) do nothing;

drop policy if exists reviews_storage_read on storage.objects;
create policy reviews_storage_read on storage.objects
  for select to anon, authenticated using (bucket_id = 'reviews');

drop policy if exists reviews_storage_insert on storage.objects;
create policy reviews_storage_insert on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'reviews');

-- Przykladowe komentarze — tylko gdy tabela jest PUSTA (bez duplikatow przy re-run)
insert into public.reviews (author, rating, body, source, approved)
select v.author, v.rating, v.body, v.source, v.approved
from (values
  ('Marco R.', 5, 'La migliore pizza di Santa Teresa! Ingredienti freschissimi.', 'google', true),
  ('Julia K.', 5, 'Chrupiace ciasto, swietny klimat i mila obsluga!', 'google', true),
  ('Thomas B.', 4, 'Great wood-fired pizza, cozy place by the square.', 'google', true),
  ('Sofia M.', 5, 'Impasto perfetto, forno a legna vero. Consiglio la diavola!', 'google', true),
  ('Anna W.', 5, 'Najlepsza pizza jaka jadlam we Wloszech!', 'local', true),
  ('Luca P.', 4, 'Buonissima, locale accogliente vicino alla piazza.', 'google', true),
  ('Peter S.', 5, 'Authentic wood-fired taste, fresh basil, great vibe.', 'local', true),
  ('Chiara R.', 5, 'Ingredienti di qualita e personale gentilissimo.', 'google', true),
  ('Marta L.', 4, 'Chrupiace ciasto i pyszny ser. Wrocimy!', 'local', true),
  ('Jean D.', 5, 'La meilleure pizza de Sardaigne, sans hesiter.', 'google', true)
) as v(author, rating, body, source, approved)
where not exists (select 1 from public.reviews);

-- Realtime (idempotentnie — bez bledu przy ponownym uruchomieniu)
do $$
begin
  alter publication supabase_realtime add table public.reviews;
exception when others then null;
end $$;
