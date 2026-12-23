-- SpabiNext — Customer Chat Inbox (dwukierunkowy czat e-mail w panelu admina)
-- Uruchom w Supabase → SQL Editor. Bezpieczne do ponownego uruchomienia.

-- 1) Konwersacje: jedna na e-mail klienta (klucz = email)
create table if not exists public.conversations (
  id              bigint generated always as identity primary key,
  email           text not null unique,
  customer_name   text,
  lang            text not null default 'en',     -- it/pl/en/es/fr/de
  code            text,
  last_message_at timestamptz not null default now(),
  unread          integer not null default 0 check (unread >= 0),
  created_at      timestamptz not null default now()
);
create index if not exists conversations_last_msg_idx on public.conversations (last_message_at desc);

-- 2) Wiadomości czatu (direction in/out)
create table if not exists public.chat_messages (
  id              bigint generated always as identity primary key,
  conversation_id bigint not null references public.conversations(id) on delete cascade,
  direction       text not null check (direction in ('in','out')),
  body_original   text not null,   -- in: język klienta · out: przetłumaczone (język klienta)
  body_it         text not null,   -- in: tłumaczenie IT · out: oryginał admina (IT)
  read            boolean not null default false,
  created_at      timestamptz not null default now()
);
create index if not exists chat_messages_conv_idx on public.chat_messages (conversation_id, created_at);

-- 3) Sygnały realtime — wzorzec 0008_order_signals.sql (tylko email + at)
create table if not exists public.chat_signals (
  id                 bigint generated always as identity primary key,
  conversation_email text,
  at                 timestamptz not null default now()
);

-- RLS
alter table public.conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_signals  enable row level security;

-- conversations / chat_messages: brak polityk dla anon → dostęp tylko service_role (adminClient).
-- chat_signals: publicznie czytelne (jak order_signals) — tylko email + at.
drop policy if exists "chat_signals readable" on public.chat_signals;
create policy "chat_signals readable"
  on public.chat_signals for select
  to anon, authenticated
  using (true);

-- Realtime: dodaj chat_signals do publikacji (ignoruj, jeśli już dodana)
do $$
begin
  begin
    execute 'alter publication supabase_realtime add table public.chat_signals';
  exception when duplicate_object then null;
  end;
end $$;

-- Trigger: każdy INSERT do chat_messages → sygnał
create or replace function public.chat_signal()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  conv_email text;
begin
  select email into conv_email from public.conversations where id = new.conversation_id;
  insert into public.chat_signals(conversation_email) values (conv_email);
  return new;
end;
$$;

drop trigger if exists chat_signal_trg on public.chat_messages;
create trigger chat_signal_trg
  after insert on public.chat_messages
  for each row execute function public.chat_signal();
