-- ============================================================
-- Spabi Express — REZERWACJE (zamówienia z odbiorem na miejscu)
-- Wklej w Supabase → SQL Editor → Run.
-- ============================================================

create table if not exists public.orders (
  id            uuid primary key default gen_random_uuid(),
  code          text unique not null,                 -- np. "SPABI-7K2Q"
  customer_name text,
  phone         text not null,
  items         jsonb not null default '[]'::jsonb,    -- [{name, qty, price}]
  note          text,
  status        text not null default 'pending'
                check (status in ('pending','preparing','ready','done','cancelled')),
  eta_min       integer,
  email         text,                                  -- (opcjonalnie) do powiadomienia
  created_at    timestamptz not null default now(),
  ready_at      timestamptz
);

-- RLS: każdy może UTWORZYĆ rezerwację z frontendu (insert),
-- ale odczyt/edycja tylko przez panel admina (service role — omija RLS).
alter table public.orders enable row level security;

drop policy if exists "orders insert by anyone" on public.orders;
create policy "orders insert by anyone"
  on public.orders for insert
  to anon, authenticated
  with check (true);

-- ------------------------------------------------------------
-- PRZEPŁYW automatyzacji (do skonfigurowania w make.com):
--
-- 1) Nowa rezerwacja → Supabase Database Webhook (INSERT na public.orders)
--    wyzwala scenariusz w make.com.
-- 2) make.com wysyła powiadomienie na WhatsApp (np. przez CallMeBot),
--    w treści: numer zamówienia `code` + pozycje + telefon klienta.
-- 3) Kucharz odpisuje na WhatsApp numerem zamówienia (np. "SPABI-7K2Q pronto").
--    make.com łapie odpowiedź i wywołuje poniższy RPC (service role):
--        select public.mark_order_ready('SPABI-7K2Q');
--    → status = 'ready', ready_at = now().
-- 4) Ta sama gałąź make.com wysyła e-mail do klienta (jeśli podał `email`),
--    że pizza jest gotowa do odbioru.
-- ------------------------------------------------------------
create or replace function public.mark_order_ready(order_code text)
returns public.orders
language sql
security definer
set search_path = public
as $$
  update public.orders
     set status = 'ready', ready_at = now()
   where code = order_code
  returning *;
$$;

-- Wywoływane tylko z zaplecza (make.com / panel admina) kluczem service_role.
revoke execute on function public.mark_order_ready(text) from anon;
