-- Team-Chat: Anhänge, Löschen von Nachrichten, „Gespräch leeren“ (nur für sich)
alter table public.staff_chat_messages add column if not exists attachments jsonb not null default '[]'::jsonb;
alter table public.staff_chat_messages add column if not exists deleted_at timestamptz;
alter table public.staff_chat_messages drop constraint if exists staff_chat_messages_body_check;
alter table public.staff_chat_messages add constraint staff_chat_messages_body_check check (char_length(body) <= 4000);
alter table public.staff_chat_reads add column if not exists cleared_id bigint not null default 0;
