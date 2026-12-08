-- Montage: Mitnehmen-Liste (für den Kunden + Werkzeug) und Abschluss (Fotos, Unterschrift, Übergabe)
alter table public.appointments add column if not exists packlist jsonb not null default '[]'::jsonb;
alter table public.appointments add column if not exists completion jsonb;
alter table public.appointments drop constraint if exists appointments_packlist_size;
alter table public.appointments add constraint appointments_packlist_size check (jsonb_typeof(packlist) = 'array' and jsonb_array_length(packlist) <= 80);
