-- ============================================================
-- SpabiNext — lajki pizz (projekt: gesncepevspjjmvntxlu)
-- Uruchom w Supabase: SQL Editor → wklej → Run
-- (albo przez MCP: apply_migration)
-- ============================================================

-- Tabela z licznikami lajków (slug = identyfikator pizzy z menu strony)
create table if not exists public.pizzas (
  id bigint generated always as identity primary key,
  slug text unique not null,
  likes integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.pizzas enable row level security;

-- Każdy może CZYTAĆ liczniki (anon + zalogowani)
drop policy if exists "public read" on public.pizzas;
create policy "public read" on public.pizzas
  for select to anon, authenticated using (true);

-- Brak bezpośrednich INSERT/UPDATE dla anon — tylko przez funkcje RPC poniżej.

-- Polub pizzę (atomowy inkrement; tworzy wiersz przy pierwszym lajku)
create or replace function public.like_pizza(pizza_slug text)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into pizzas (slug, likes) values (pizza_slug, 1)
  on conflict (slug) do update
    set likes = pizzas.likes + 1, updated_at = now()
  returning likes;
$$;

-- Cofnij polubienie (nie schodzi poniżej zera)
create or replace function public.unlike_pizza(pizza_slug text)
returns integer
language sql
security definer
set search_path = public
as $$
  update pizzas
     set likes = greatest(likes - 1, 0), updated_at = now()
   where slug = pizza_slug
  returning likes;
$$;

revoke all on function public.like_pizza(text) from public;
revoke all on function public.unlike_pizza(text) from public;
grant execute on function public.like_pizza(text) to anon, authenticated;
grant execute on function public.unlike_pizza(text) to anon, authenticated;

-- Startowe wiersze dla pizz z menu (0 lajków)
insert into public.pizzas (slug, likes) values
  ('margherita', 0),
  ('diavola', 0),
  ('quattro-formaggi', 0),
  ('prosciutto-rucola', 0),
  ('capricciosa', 0),
  ('tartufo', 0),
  ('marinara', 0),
  ('calzone', 0)
on conflict (slug) do nothing;
