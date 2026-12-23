-- SpabiNext — realtime dla panelu admina (bezpiecznie)
-- Tabela-sygnałów: TYLKO code + status (bez danych osobowych), publicznie
-- czytelna i objęta Realtime. Trigger na orders wrzuca sygnał przy każdej
-- zmianie (INSERT/UPDATE) — także gdy pisze Make (Telegram → baza).
-- Admin nasłuchuje INSERT na order_signals i odświeża listę natychmiast.
-- Uruchom w Supabase → SQL Editor.

create table if not exists public.order_signals (
  id     bigint generated always as identity primary key,
  code   text,
  status text,
  at     timestamptz not null default now()
);

alter table public.order_signals enable row level security;

drop policy if exists "order_signals readable" on public.order_signals;
create policy "order_signals readable"
  on public.order_signals for select
  to anon, authenticated
  using (true);

-- Realtime: dodaj tabelę do publikacji (ignoruj, jeśli już dodana)
do $$
begin
  begin
    execute 'alter publication supabase_realtime add table public.order_signals';
  exception when duplicate_object then null;
  end;
end $$;

-- Trigger: każda zmiana orders → sygnał
create or replace function public.orders_signal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.order_signals(code, status) values (new.code, new.status);
  return new;
end;
$$;

drop trigger if exists orders_signal_trg on public.orders;
create trigger orders_signal_trg
  after insert or update on public.orders
  for each row execute function public.orders_signal();

-- Sprzątanie starych sygnałów (opcjonalnie uruchamiaj ręcznie/CRON):
-- delete from public.order_signals where at < now() - interval '2 days';
