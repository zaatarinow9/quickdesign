-- 3D-Druck: Farben je Material (Name + HEX) und Material „PLA oder PETG“ mit den vorhandenen Farben
alter table public.print_materials add column if not exists colors jsonb not null default '[]'::jsonb;
do $$ begin
  alter table public.print_materials add constraint print_materials_colors_chk check (jsonb_typeof(colors) = 'array' and jsonb_array_length(colors) <= 60);
exception when duplicate_object then null; end $$;

insert into public.print_materials (name, description, sort, kind, colors)
select 'PLA oder PETG', 'Vorhandene Filamente – Farbe beim Zuordnen wählen', 0, '3d',
  '[{"name":"Rot","hex":"#E53935"},{"name":"Gelb","hex":"#FDD835"},{"name":"Schwarz","hex":"#1A1A1A"},{"name":"Dunkelblau","hex":"#1A237E"},{"name":"Hellblau","hex":"#4FC3F7"},{"name":"Lila","hex":"#8E24AA"},{"name":"Orange","hex":"#FB8C00"},{"name":"Transparent","hex":"transparent"},{"name":"Weiß","hex":"#FFFFFF"},{"name":"Gold","hex":"#D4AF37"}]'::jsonb
where not exists (select 1 from public.print_materials where kind = '3d' and name = 'PLA oder PETG' and active);

-- Stückzahl je Druckdatei
alter table public.files add column if not exists print_qty integer not null default 1;
do $$ begin
  alter table public.files add constraint files_print_qty_chk check (print_qty between 1 and 9999);
exception when duplicate_object then null; end $$;

-- Option „Nur plotten“ (Cutter-Plotter, ohne Druck) in „Heute drucken“
insert into public.print_materials (name, description, sort, kind)
select 'Nur plotten (Cutter-Plotter)', 'Folie wird nur geschnitten, nicht gedruckt – Schriftzüge, Logos, Beschriftungen', 6, 'druck'
where not exists (select 1 from public.print_materials where name = 'Nur plotten (Cutter-Plotter)' and active);
