-- Team-Chat: Reaktionen (eine pro Person und Nachricht, wie WhatsApp) + Zeitpunkt des Lesens
create table if not exists public.staff_chat_reactions (
  message_id bigint not null references public.staff_chat_messages(id) on delete cascade,
  user_email text not null,
  conv text not null,
  emoji text not null check (char_length(emoji) between 1 and 16),
  created_at timestamptz not null default now(),
  primary key (message_id, user_email)
);
create index if not exists staff_chat_reactions_conv_idx on public.staff_chat_reactions (conv, message_id);
alter table public.staff_chat_reactions enable row level security;
revoke all on public.staff_chat_reactions from anon, authenticated;

alter table public.staff_chat_reads add column if not exists read_at timestamptz not null default now();

drop trigger if exists admin_live_ping on public.staff_chat_reactions;
create trigger admin_live_ping after insert or update or delete on public.staff_chat_reactions
  for each statement execute function public.admin_live_ping();
