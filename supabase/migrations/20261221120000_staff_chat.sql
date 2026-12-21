-- Team-Chat in der Verwaltung: Einzelgespräche + Gruppe „Alle“
-- Gesprächs-Schlüssel: 'all' oder 'dm:<email-a>|<email-b>' (alphabetisch). Zugriff nur über den Server (Service-Rolle).
create table if not exists public.staff_chat_messages (
  id bigint generated always as identity primary key,
  conv text not null check (conv = 'all' or conv like 'dm:%|%'),
  sender_email text not null check (char_length(sender_email) between 3 and 254),
  body text not null check (char_length(body) between 1 and 4000),
  urgent boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists staff_chat_messages_conv on public.staff_chat_messages (conv, id desc);
alter table public.staff_chat_messages enable row level security;
revoke all on public.staff_chat_messages from anon, authenticated;

create table if not exists public.staff_chat_reads (
  user_email text not null,
  conv text not null,
  last_read_id bigint not null default 0,
  primary key (user_email, conv)
);
alter table public.staff_chat_reads enable row level security;
revoke all on public.staff_chat_reads from anon, authenticated;

-- Live: offene Verwaltungen erfahren „es gibt Neues“ (ohne Inhalt) über den bestehenden Kanal
drop trigger if exists admin_live_ping on public.staff_chat_messages;
create trigger admin_live_ping after insert or update or delete on public.staff_chat_messages
  for each statement execute function public.admin_live_ping();
