-- SR.BOSS Hair Artist – Galerie mit Admin-Login
-- Einmal im Supabase-Projekt ausführen (SQL Editor → einfügen → Run).
-- Danach: Admin-E-Mail unten bei "admins" eintragen und den Benutzer unter
-- Authentication → Users → "Add user" mit Passwort anlegen ("Auto Confirm User" anhaken).

-- 1) Wer darf verwalten? (nur E-Mails in dieser Liste)
create table if not exists public.admins (
  email text primary key
);
alter table public.admins enable row level security;
-- keine Policies: von außen weder lesbar noch änderbar

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 2) Galerie-Einträge
create table if not exists public.galerie (
  id bigint generated always as identity primary key,
  pfad text,          -- Datei im Storage-Bucket "galerie" (für hochgeladene Bilder)
  url text,           -- alternativ: fester Pfad auf der Website (für die ersten Bilder)
  text text not null default '',
  kategorie text not null default 'Damen',
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  constraint bild_quelle check (pfad is not null or url is not null)
);
alter table public.galerie enable row level security;

create policy "Galerie öffentlich lesbar" on public.galerie
  for select to anon, authenticated using (true);
create policy "Admins fügen hinzu" on public.galerie
  for insert to authenticated with check ((select public.is_admin()));
create policy "Admins ändern" on public.galerie
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "Admins löschen" on public.galerie
  for delete to authenticated using ((select public.is_admin()));

-- 3) Bilder-Speicher (öffentlich lesbar, max. 5 MB, nur Bilder)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('galerie', 'galerie', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

create policy "Admins laden hoch" on storage.objects
  for insert to authenticated with check (bucket_id = 'galerie' and (select public.is_admin()));
create policy "Admins ersetzen" on storage.objects
  for update to authenticated using (bucket_id = 'galerie' and (select public.is_admin()));
create policy "Admins löschen Dateien" on storage.objects
  for delete to authenticated using (bucket_id = 'galerie' and (select public.is_admin()));

-- 4) Startbilder (liegen bereits auf der Website)
insert into public.galerie (url, text, kategorie, sort) values
  ('assets/img/nachher-1.jpg?v=2', 'Von orange-stichig zu natürlichem Braun', 'Farbe', 1),
  ('assets/img/nachher-3.jpg?v=2', 'Blond zu kühlem Silber', 'Farbe', 2),
  ('assets/img/herren.jpg?v=2', 'Herrenbereich – Pflege bis ins Detail', 'Herren', 3),
  ('assets/img/nachher-2.jpg?v=2', 'Dunkel zu warmem Braun-Gold', 'Damen', 4),
  ('assets/img/salon-innen.jpg?v=2', 'Unser Salon in der Sudetenstraße', 'Salon', 5),
  ('assets/img/team.jpg?v=2', 'Das Team bei der Arbeit', 'Herren', 6),
  ('assets/img/salon-lounge.jpg?v=2', 'Wartebereich mit Tee & Kaffee', 'Salon', 7),
  ('assets/img/aussen.jpg?v=2', 'Ladenfront – Sudetenstr. 69', 'Salon', 8);

-- 4b) Vorher/Nachher-Paare (Startseite)
create table if not exists public.vorher_nachher (
  id bigint generated always as identity primary key,
  vorher_pfad text, vorher_url text,
  nachher_pfad text, nachher_url text,
  text text not null default '',
  ort text not null default 'beide' check (ort in ('start','galerie','beide')),
  kategorie text not null default 'Farbe',
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  constraint vorher_quelle check (vorher_pfad is not null or vorher_url is not null),
  constraint nachher_quelle check (nachher_pfad is not null or nachher_url is not null)
);
alter table public.vorher_nachher enable row level security;
create policy "VN öffentlich lesbar" on public.vorher_nachher
  for select to anon, authenticated using (true);
create policy "VN Admins fügen hinzu" on public.vorher_nachher
  for insert to authenticated with check ((select public.is_admin()));
create policy "VN Admins ändern" on public.vorher_nachher
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "VN Admins löschen" on public.vorher_nachher
  for delete to authenticated using ((select public.is_admin()));

insert into public.vorher_nachher (vorher_url, nachher_url, text, sort) values
  ('assets/img/vorher-1.jpg?v=2', 'assets/img/nachher-1.jpg?v=2', 'Von orange-stichig zu natürlichem Braun – in einer Sitzung', 1),
  ('assets/img/vorher-2.jpg?v=2', 'assets/img/nachher-2.jpg?v=2', 'Dunkel zu warmem Braun-Gold', 2),
  ('assets/img/vorher-3.jpg?v=2', 'assets/img/nachher-3.jpg?v=2', 'Blond zu kühlem Silber', 3);

-- 4c) Rechte für die Daten-API (falls "Grant API access automatically" aus ist)
grant select on public.galerie, public.vorher_nachher to anon, authenticated;
grant insert, update, delete on public.galerie, public.vorher_nachher to authenticated;

-- 5) Admin-E-Mail eintragen (anpassen!):
-- insert into public.admins (email) values ('evren@beispiel.de');
