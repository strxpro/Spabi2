-- ============================================================
-- SpabiNext / Spabi Express — schemat lajków pizz
-- Wklej całość w Supabase → SQL Editor → Run.
-- Bezpieczne do wielokrotnego uruchomienia (idempotentne).
-- ============================================================

-- Tabela pizz z licznikiem lajków
create table if not exists public.pizzas (
  slug  text primary key,
  likes integer not null default 0 check (likes >= 0)
);

-- Seed / uzupełnienie pozycji menu (nie nadpisuje istniejących liczników)
insert into public.pizzas (slug) values
  ('margherita'),
  ('marinara'),
  ('diavola'),
  ('quattro-formaggi'),
  ('prosciutto-rucola'),
  ('capricciosa'),
  ('tartufo'),
  ('calzone')
on conflict (slug) do nothing;

-- ------------------------------------------------------------
-- RLS: każdy (anon) może CZYTAĆ liczniki, ale NIE modyfikować
-- ich bezpośrednio. Zmiany tylko przez atomowe RPC niżej.
-- ------------------------------------------------------------
alter table public.pizzas enable row level security;

drop policy if exists "pizzas readable by everyone" on public.pizzas;
create policy "pizzas readable by everyone"
  on public.pizzas for select
  to anon, authenticated
  using (true);

-- ------------------------------------------------------------
-- Atomowe RPC: like / unlike. SECURITY DEFINER omija RLS,
-- więc anon nie potrzebuje uprawnień do UPDATE na tabeli.
-- Zwracają nowy licznik (integer).
-- ------------------------------------------------------------
create or replace function public.like_pizza(pizza_slug text)
returns integer
language sql
security definer
set search_path = public
as $$
  insert into public.pizzas (slug, likes) values (pizza_slug, 1)
  on conflict (slug) do update set likes = public.pizzas.likes + 1
  returning likes;
$$;

create or replace function public.unlike_pizza(pizza_slug text)
returns integer
language sql
security definer
set search_path = public
as $$
  update public.pizzas
     set likes = greatest(0, likes - 1)
   where slug = pizza_slug
  returning likes;
$$;

grant execute on function public.like_pizza(text)   to anon, authenticated;
grant execute on function public.unlike_pizza(text) to anon, authenticated;
