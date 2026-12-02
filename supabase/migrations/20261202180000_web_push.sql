-- Desktop-Benachrichtigungen (Web Push) für die Verwaltung
-- Jede neue Zeile in staff_notifications wird zusätzlich an die Browser der Mitarbeiter geschickt
-- (Versand über /api/push/dispatch, weil Web Push verschlüsselt + signiert werden muss).

-- Browser-Abos (ein Eintrag je Gerät/Browser)
create table if not exists public.staff_web_push (
  id uuid primary key default gen_random_uuid(),
  user_email text not null check (char_length(user_email) between 3 and 254),
  endpoint text not null unique check (char_length(endpoint) <= 1000),
  p256dh text not null check (char_length(p256dh) <= 200),
  auth text not null check (char_length(auth) <= 100),
  device text check (char_length(device) <= 120),
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);
create index if not exists staff_web_push_user on public.staff_web_push (lower(user_email));
alter table public.staff_web_push enable row level security;
revoke all on public.staff_web_push from anon, authenticated;

-- persönliche Einstellungen (gelten für alle Geräte der Person)
create table if not exists public.staff_push_prefs (
  user_email text primary key,
  categories text[] not null default array['anfrage', 'shop', 'datei', 'projekt', 'dokument', 'system'],
  quiet_from smallint check (quiet_from between 0 and 23),
  quiet_to smallint check (quiet_to between 0 and 23),
  sound boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.staff_push_prefs enable row level security;
revoke all on public.staff_push_prefs from anon, authenticated;

-- VAPID-Schlüssel (werden beim ersten Gebrauch vom Server erzeugt, nur mit Service-Rolle lesbar)
create table if not exists public.web_push_keys (
  id smallint primary key default 1 check (id = 1),
  public_key text not null,
  private_key text not null,
  created_at timestamptz not null default now()
);
alter table public.web_push_keys enable row level security;
revoke all on public.web_push_keys from anon, authenticated;

-- jede Benachrichtigung höchstens einmal an die Browser
alter table public.staff_notifications add column if not exists web_sent_at timestamptz;

create or replace function public.staff_webpush_dispatch()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.staff_web_push) then
    perform net.http_post(
      url := 'https://www.quickdesign24.de/api/push/dispatch',
      body := jsonb_build_object('id', new.id),
      headers := '{"Content-Type": "application/json"}'::jsonb,
      timeout_milliseconds := 10000
    );
  end if;
  return new;
exception when others then
  raise warning 'web push dispatch: %', sqlerrm;
  return new;
end;
$$;
revoke execute on function public.staff_webpush_dispatch() from public, anon, authenticated;

drop trigger if exists staff_notifications_webpush on public.staff_notifications;
create trigger staff_notifications_webpush
  after insert on public.staff_notifications
  for each row execute function public.staff_webpush_dispatch();
