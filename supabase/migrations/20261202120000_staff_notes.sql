-- Merkzettel: schnelle persönliche Punkte je Mitarbeiter (nur für die Person selbst sichtbar)
-- Titel genügt; optional Frist (Datum + Uhrzeit). Erinnerungen per Push:
--   • alle 3 Stunden tagsüber (8–21 Uhr Berlin), solange offene Punkte da sind
--   • einmal 30 Minuten vor einer Frist
create table if not exists public.staff_notes (
  id uuid primary key default gen_random_uuid(),
  user_email text not null,
  title text not null check (char_length(title) between 1 and 300),
  done boolean not null default false,
  done_at timestamptz,
  due_at timestamptz,
  due_notified boolean not null default false,
  sort double precision not null default extract(epoch from now()),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists staff_notes_user on public.staff_notes (user_email, done, sort);
alter table public.staff_notes enable row level security;
revoke all on public.staff_notes from anon, authenticated;

-- Frist geändert → Erinnerung erneut erlauben
create or replace function public.staff_notes_touch()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  if new.due_at is distinct from old.due_at then new.due_notified := false; end if;
  if new.done and not old.done then new.done_at := now(); end if;
  if not new.done then new.done_at := null; end if;
  return new;
end $$;
drop trigger if exists staff_notes_touch on public.staff_notes;
create trigger staff_notes_touch before update on public.staff_notes for each row execute function public.staff_notes_touch();

drop trigger if exists admin_live_ping on public.staff_notes;
create trigger admin_live_ping after insert or update or delete on public.staff_notes for each statement execute function public.admin_live_ping();

-- letzter Sammel-Hinweis je Person
create table if not exists public.staff_note_state (
  user_email text primary key,
  last_digest_at timestamptz not null default now()
);
alter table public.staff_note_state enable row level security;
revoke all on public.staff_note_state from anon, authenticated;

create or replace function public.staff_note_reminders()
returns void language plpgsql security definer set search_path = '' as $$
declare
  r record;
  local_hour int := extract(hour from (now() at time zone 'Europe/Berlin'));
begin
  -- 1) Frist in den nächsten 30 Minuten (oder schon überfällig, aber noch nicht erinnert)
  for r in
    select id, user_email, title, due_at from public.staff_notes
     where not done and due_at is not null and not due_notified and due_at <= now() + interval '30 minutes'
  loop
    perform public.staff_notify('system',
      case when r.due_at <= now() then 'Überfällig: ' else 'Bald fällig: ' end || r.title,
      'Frist ' || to_char(r.due_at at time zone 'Europe/Berlin', 'DD.MM. HH24:MI') || ' Uhr – im Merkzettel abhaken, wenn erledigt.',
      case when r.due_at <= now() then 'متأخر: ' else 'قريباً: ' end || r.title,
      'الموعد ' || to_char(r.due_at at time zone 'Europe/Berlin', 'DD.MM. HH24:MI') || ' – علّمها كمنجزة عند الانتهاء.',
      '/notes', r.user_email);
    update public.staff_notes set due_notified = true where id = r.id;
  end loop;

  -- 2) Sammel-Erinnerung alle 3 Stunden tagsüber, solange offene Punkte da sind
  if local_hour between 8 and 20 then
    for r in
      select n.user_email, count(*) as open, string_agg(n.title, ' · ' order by n.due_at nulls last, n.sort) as titles
        from public.staff_notes n
        left join public.staff_note_state s on s.user_email = n.user_email
       where not n.done
         and (s.last_digest_at is null or s.last_digest_at <= now() - interval '3 hours')
         and n.created_at <= now() - interval '30 minutes'
       group by n.user_email
    loop
      perform public.staff_notify('system',
        'Nicht vergessen: ' || r.open || case when r.open = 1 then ' offener Punkt' else ' offene Punkte' end,
        left(r.titles, 180),
        'لا تنسَ: ' || r.open || ' مهام مفتوحة',
        left(r.titles, 180),
        '/notes', r.user_email);
      insert into public.staff_note_state (user_email, last_digest_at) values (r.user_email, now())
        on conflict (user_email) do update set last_digest_at = now();
    end loop;
  end if;
exception when others then
  raise warning 'note reminders: %', sqlerrm;
end $$;
revoke execute on function public.staff_note_reminders() from public, anon, authenticated;

select cron.unschedule(jobid) from cron.job where command = 'select public.staff_note_reminders()';
select cron.schedule('staff-note-reminders', '*/10 * * * *', 'select public.staff_note_reminders()');
