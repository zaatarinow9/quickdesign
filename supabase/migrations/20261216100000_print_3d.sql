-- 3D-Druck: eigene Warteschlange („3D-Druck/Heute drucken“) und eigene Materialliste
alter table public.print_materials add column if not exists kind text not null default 'druck';
do $$ begin
  alter table public.print_materials add constraint print_materials_kind_chk check (kind in ('druck', '3d'));
exception when duplicate_object then null; end $$;
create index if not exists print_materials_kind_idx on public.print_materials (kind, sort) where active;

insert into public.print_materials (name, description, sort, kind)
select * from (values
  ('PLA', 'Standard-Filament – formstabil, für Modelle, Schilder, Halterungen innen', 1, '3d'),
  ('PETG', 'Robust und etwas flexibel, witterungsbeständiger – für außen und Funktionsteile', 2, '3d'),
  ('ABS / ASA', 'Hitze- und UV-beständig (ASA) – für Teile im Freien oder mit Wärme', 3, '3d'),
  ('TPU (flexibel)', 'Gummiartig und elastisch – Dichtungen, Puffer, Schutzhüllen', 4, '3d'),
  ('Resin (Harz)', 'Sehr fein und glatt – kleine Details, Figuren, Prototypen', 5, '3d')
) as v(name, description, sort, kind)
where not exists (select 1 from public.print_materials where kind = '3d');
