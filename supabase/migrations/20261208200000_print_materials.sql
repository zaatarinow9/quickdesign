-- Druck: Material/Ausführung je Druckdatei (beim Hochladen in „Heute drucken“ abgefragt).
-- Die Liste ist in der Verwaltung frei erweiterbar.
create table if not exists public.print_materials (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  description text check (description is null or char_length(description) <= 200),
  sort double precision not null default extract(epoch from now()),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.print_materials enable row level security;
revoke all on public.print_materials from anon, authenticated;

alter table public.files add column if not exists print_material text check (print_material is null or char_length(print_material) <= 80);

insert into public.print_materials (name, description, sort)
select * from (values
  ('PVC-Banner (Frontlit)', 'Plane für außen, mit Saum und Ösen', 1),
  ('Klebefolie, grau kaschiert (Blockout)', 'Monomere Folie mit grauem Kleber – deckt Untergründe ab, z. B. Schaufenster', 2),
  ('Backlit-Folie (transluzent)', 'Durchscheinend für Leuchtkästen und beleuchtete Flächen', 3),
  ('Transparente Folie', 'Glasklar, z. B. für Glasflächen', 4),
  ('Druck mit Konturschnitt (Print & Cut)', 'Gedruckt und entlang der Kontur geplottet – Aufkleber, Logos', 5)
) as v(name, description, sort)
where not exists (select 1 from public.print_materials);
