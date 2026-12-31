-- INSTAGRAM: Import der vorhandenen Beiträge + Grundlage für den automatischen Abgleich
-- Einmal im SQL-Editor ausführen (nach setup.sql). Kann gefahrlos wiederholt werden.

-- 1) Neue Spalten: Herkunft (verhindert Doppelte) und Sichtbarkeit (unsichere Bilder warten auf Freigabe)
alter table public.galerie        add column if not exists insta_id text unique;
alter table public.galerie        add column if not exists sichtbar boolean not null default true;
alter table public.vorher_nachher add column if not exists insta_id text unique;
alter table public.vorher_nachher add column if not exists sichtbar boolean not null default true;

-- Besucher sehen nur Freigegebenes, Admins alles
alter policy "Galerie öffentlich lesbar" on public.galerie using (sichtbar);
alter policy "VN öffentlich lesbar" on public.vorher_nachher using (sichtbar);
drop policy if exists "Admins sehen alles" on public.galerie;
create policy "Admins sehen alles" on public.galerie
  for select to authenticated using ((select public.is_admin()));
drop policy if exists "VN Admins sehen alles" on public.vorher_nachher;
create policy "VN Admins sehen alles" on public.vorher_nachher
  for select to authenticated using ((select public.is_admin()));

-- 2) Protokoll: welche Beiträge schon verarbeitet sind (gelöschte Bilder kommen so nicht zurück)
create table if not exists public.insta_log (
  insta_id text primary key,
  ergebnis text not null,
  hinweis text not null default '',
  versuche integer not null default 1,
  zeit timestamptz not null default now()
);
alter table public.insta_log enable row level security;
drop policy if exists "Admins lesen Protokoll" on public.insta_log;
create policy "Admins lesen Protokoll" on public.insta_log
  for select to authenticated using ((select public.is_admin()));
grant select on public.insta_log to authenticated;
grant select, insert, update, delete on public.insta_log to service_role;

-- 3) Instagram-Zugang (nur für die Server-Funktion lesbar, wird automatisch verlängert)
create table if not exists public.insta_zugang (
  id integer primary key default 1 check (id = 1),
  token text not null,
  erneuert timestamptz not null default now()
);
alter table public.insta_zugang enable row level security;
revoke all on public.insta_zugang from anon, authenticated;
grant select, insert, update on public.insta_zugang to service_role;
grant select, insert on public.galerie, public.vorher_nachher to service_role;

-- 4) Vorhandene Instagram-Bilder eintragen (Dateien liegen in assets/galerie/insta/)
insert into public.vorher_nachher (vorher_url, nachher_url, text, kategorie, ort, sort, insta_id) values
  ('assets/galerie/insta/DhfXcHFxQUE-v.jpg', 'assets/galerie/insta/DhfXcHFxQUE-n.jpg', 'Herausgewachsenes Blond zu weichem Balayage', 'Damen', 'galerie', 100, 'DhfXcHFxQUE'),
  ('assets/galerie/insta/Dgw1xCftZCf-v.jpg', 'assets/galerie/insta/Dgw1xCftZCf-n.jpg', 'Dunkelbraun zu sanftem Braun-Gold', 'Damen', 'galerie', 101, 'Dgw1xCftZCf'),
  ('assets/galerie/insta/DgZlonTRSHd-v.jpg', 'assets/galerie/insta/DgZlonTRSHd-n.jpg', 'Dunkles Haar zu warmem Karamell', 'Damen', 'galerie', 102, 'DgZlonTRSHd'),
  ('assets/galerie/insta/Df63JVRhR8U-v.jpg', 'assets/galerie/insta/Df63JVRhR8U-n.jpg', 'Ansatz und Strähnen zu hellem Silberblond', 'Damen', 'galerie', 103, 'Df63JVRhR8U'),
  ('assets/galerie/insta/Dfo6Cz0uKl9-v.jpg', 'assets/galerie/insta/Dfo6Cz0uKl9-n.jpg', 'Blond zu natürlichem Beige-Braun', 'Damen', 'galerie', 104, 'Dfo6Cz0uKl9'),
  ('assets/galerie/insta/De4IqcEuosG-v.jpg', 'assets/galerie/insta/De4IqcEuosG-n.jpg', 'Schwarz zu kräftigem Burgunderrot', 'Damen', 'galerie', 105, 'De4IqcEuosG'),
  ('assets/galerie/insta/Dejyp1uNI0e-v.jpg', 'assets/galerie/insta/Dejyp1uNI0e-n.jpg', 'Blond zu Silbergrau mit dunklem Ansatz', 'Damen', 'galerie', 106, 'Dejyp1uNI0e'),
  ('assets/galerie/insta/Deg328wNr4j-v.jpg', 'assets/galerie/insta/Deg328wNr4j-n.jpg', 'Braun zu hellem Blond mit Wellen', 'Damen', 'galerie', 107, 'Deg328wNr4j'),
  ('assets/galerie/insta/DeOZtGsOn5v-v.jpg', 'assets/galerie/insta/DeOZtGsOn5v-n.jpg', 'Goldblond zu kühlen Silberlocken', 'Damen', 'galerie', 108, 'DeOZtGsOn5v'),
  ('assets/galerie/insta/Dd84NoTuJCn-v.jpg', 'assets/galerie/insta/Dd84NoTuJCn-n.jpg', 'Mehr Länge und Volumen in Blond', 'Damen', 'galerie', 109, 'Dd84NoTuJCn'),
  ('assets/galerie/insta/DdrAmMfNzSy-v.jpg', 'assets/galerie/insta/DdrAmMfNzSy-n.jpg', 'Blond zu kühlem Blau-Silber', 'Damen', 'galerie', 110, 'DdrAmMfNzSy'),
  ('assets/galerie/insta/Db54epDtE7R-v.jpg', 'assets/galerie/insta/Db54epDtE7R-n.jpg', 'Rötliche Strähnen zu natürlichem Blond', 'Damen', 'galerie', 111, 'Db54epDtE7R'),
  ('assets/galerie/insta/DbLA0Rwsqe0-v.jpg', 'assets/galerie/insta/DbLA0Rwsqe0-n.jpg', 'Warmes Blond zu kühlem Perlblond', 'Damen', 'galerie', 112, 'DbLA0Rwsqe0'),
  ('assets/galerie/insta/DZz9OvSMf_L-v.jpg', 'assets/galerie/insta/DZz9OvSMf_L-n.jpg', 'Braun zu sanften Blondsträhnen', 'Damen', 'galerie', 113, 'DZz9OvSMf_L'),
  ('assets/galerie/insta/DZh3c-eMQW8-v.jpg', 'assets/galerie/insta/DZh3c-eMQW8-n.jpg', 'Blond mit zarten Rosé-Akzenten', 'Damen', 'galerie', 114, 'DZh3c-eMQW8'),
  ('assets/galerie/insta/DZFH7EYsBRB-v.jpg', 'assets/galerie/insta/DZFH7EYsBRB-n.jpg', 'Dunkelbraun zu hellem Blond in zwei Sitzungen', 'Damen', 'galerie', 115, 'DZFH7EYsBRB'),
  ('assets/galerie/insta/DX_tqUxDEIn-v.jpg', 'assets/galerie/insta/DX_tqUxDEIn-n.jpg', 'Mattes Braun zu glänzendem Karamell', 'Damen', 'galerie', 116, 'DX_tqUxDEIn'),
  ('assets/galerie/insta/DX_q4jVDKkj-v.jpg', 'assets/galerie/insta/DX_q4jVDKkj-n.jpg', 'Blond zu kühlem Beige mit dunklem Ansatz', 'Damen', 'galerie', 117, 'DX_q4jVDKkj'),
  ('assets/galerie/insta/DX_ollFjHpA-v.jpg', 'assets/galerie/insta/DX_ollFjHpA-n.jpg', 'Blond zu silbernen Locken', 'Damen', 'galerie', 118, 'DX_ollFjHpA'),
  ('assets/galerie/insta/DWI8kb3jP66-v.jpg', 'assets/galerie/insta/DWI8kb3jP66-n.jpg', 'Rötliches Blond zu Goldblond', 'Damen', 'galerie', 119, 'DWI8kb3jP66'),
  ('assets/galerie/insta/DV1ql6BjHTG-v.jpg', 'assets/galerie/insta/DV1ql6BjHTG-n.jpg', 'Mattes Blond zu hellen Wellen', 'Damen', 'galerie', 120, 'DV1ql6BjHTG'),
  ('assets/galerie/insta/DVeJbStjF4U-v.jpg', 'assets/galerie/insta/DVeJbStjF4U-n.jpg', 'Dunkles Haar zu warmem Balayage', 'Damen', 'galerie', 121, 'DVeJbStjF4U'),
  ('assets/galerie/insta/DIoiEzAtQ-u-v.jpg', 'assets/galerie/insta/DIoiEzAtQ-u-n.jpg', 'Blond zu leuchtendem Kupfer', 'Damen', 'galerie', 122, 'DIoiEzAtQ-u'),
  ('assets/galerie/insta/DH9TApoN409-v.jpg', 'assets/galerie/insta/DH9TApoN409-n.jpg', 'Gelbstich zu kühlem Blond', 'Damen', 'galerie', 123, 'DH9TApoN409'),
  ('assets/galerie/insta/DHhstu_omfu-v.jpg', 'assets/galerie/insta/DHhstu_omfu-n.jpg', 'Kurzes Blond zu langen hellen Wellen', 'Damen', 'galerie', 124, 'DHhstu_omfu'),
  ('assets/galerie/insta/DHhsqg7I1Sx-v.jpg', 'assets/galerie/insta/DHhsqg7I1Sx-n.jpg', 'Braun-Blond zu hellem Silber', 'Damen', 'galerie', 125, 'DHhsqg7I1Sx'),
  ('assets/galerie/insta/DHhsn31IpGI-v.jpg', 'assets/galerie/insta/DHhsn31IpGI-n.jpg', 'Warmes Blond zu dunklem Aschbraun', 'Damen', 'galerie', 126, 'DHhsn31IpGI'),
  ('assets/galerie/insta/DHhsiSOoG92-v.jpg', 'assets/galerie/insta/DHhsiSOoG92-n.jpg', 'Dunkelbraun zu hellem Beigeblond', 'Damen', 'galerie', 127, 'DHhsiSOoG92'),
  ('assets/galerie/insta/DHhsPS2o0_d-v.jpg', 'assets/galerie/insta/DHhsPS2o0_d-n.jpg', 'Warmes Blond zu hellem Beigeblond', 'Damen', 'galerie', 128, 'DHhsPS2o0_d'),
  ('assets/galerie/insta/DHhsNc1oiP8-v.jpg', 'assets/galerie/insta/DHhsNc1oiP8-n.jpg', 'Goldblond zu kühlem Aschblond', 'Damen', 'galerie', 129, 'DHhsNc1oiP8'),
  ('assets/galerie/insta/DHhsLU6oMKi-v.jpg', 'assets/galerie/insta/DHhsLU6oMKi-n.jpg', 'Blond zu leuchtendem Rot', 'Damen', 'galerie', 130, 'DHhsLU6oMKi'),
  ('assets/galerie/insta/DHhsGCmo2Ho-v.jpg', 'assets/galerie/insta/DHhsGCmo2Ho-n.jpg', 'Rotbraun zu kühlem Aschbraun', 'Damen', 'galerie', 131, 'DHhsGCmo2Ho'),
  ('assets/galerie/insta/DHhsEC0IfWH-v.jpg', 'assets/galerie/insta/DHhsEC0IfWH-n.jpg', 'Dunkelbraun zu kühlem Blond', 'Damen', 'galerie', 132, 'DHhsEC0IfWH'),
  ('assets/galerie/insta/DHhsCPQIBii-v.jpg', 'assets/galerie/insta/DHhsCPQIBii-n.jpg', 'Warmes Ombré zu silbernen Wellen', 'Damen', 'galerie', 133, 'DHhsCPQIBii'),
  ('assets/galerie/insta/DHhsALXo9jW-v.jpg', 'assets/galerie/insta/DHhsALXo9jW-n.jpg', 'Kupferstich zu hellem Beigeblond', 'Damen', 'galerie', 134, 'DHhsALXo9jW'),
  ('assets/galerie/insta/DHhr90mIP67-v.jpg', 'assets/galerie/insta/DHhr90mIP67-n.jpg', 'Kupfer zu kühlen blonden Locken', 'Damen', 'galerie', 135, 'DHhr90mIP67'),
  ('assets/galerie/insta/DHhr551Iuvm-v.jpg', 'assets/galerie/insta/DHhr551Iuvm-n.jpg', 'Herausgewachsene Farbe zu weichem Balayage', 'Damen', 'galerie', 136, 'DHhr551Iuvm'),
  ('assets/galerie/insta/DHhr30HoZxy-v.jpg', 'assets/galerie/insta/DHhr30HoZxy-n.jpg', 'Orange-Stich zu Silbergrau', 'Damen', 'galerie', 137, 'DHhr30HoZxy'),
  ('assets/galerie/insta/DHhrx5Yo0CB-v.jpg', 'assets/galerie/insta/DHhrx5Yo0CB-n.jpg', 'Goldblond zu glänzendem Aschblond', 'Damen', 'galerie', 138, 'DHhrx5Yo0CB'),
  ('assets/galerie/insta/DHhrvaqoBE7-v.jpg', 'assets/galerie/insta/DHhrvaqoBE7-n.jpg', 'Rötliches Blond zu hellem Silberblond', 'Damen', 'galerie', 139, 'DHhrvaqoBE7'),
  ('assets/galerie/insta/DHhrtTcI5E3-v.jpg', 'assets/galerie/insta/DHhrtTcI5E3-n.jpg', 'Dunkelbraun zu hellem Blond', 'Damen', 'galerie', 140, 'DHhrtTcI5E3'),
  ('assets/galerie/insta/DHhrq_aIIto-v.jpg', 'assets/galerie/insta/DHhrq_aIIto-n.jpg', 'Braun mit Strähnen zu gleichmäßigem Blond', 'Damen', 'galerie', 141, 'DHhrq_aIIto'),
  ('assets/galerie/insta/DHhrnRoICGU-v.jpg', 'assets/galerie/insta/DHhrnRoICGU-n.jpg', 'Gelbliche Längen zu kühlen Wellen', 'Damen', 'galerie', 142, 'DHhrnRoICGU'),
  ('assets/galerie/insta/DHhrk09I-hr-v.jpg', 'assets/galerie/insta/DHhrk09I-hr-n.jpg', 'Rotbraun zu Balayage mit Wellen', 'Damen', 'galerie', 143, 'DHhrk09I-hr'),
  ('assets/galerie/insta/DHhrixVoy3t-v.jpg', 'assets/galerie/insta/DHhrixVoy3t-n.jpg', 'Dunkler Ansatz zu gleichmäßigem Silberblond', 'Damen', 'galerie', 144, 'DHhrixVoy3t'),
  ('assets/galerie/insta/DHhre_ioi8O-v.jpg', 'assets/galerie/insta/DHhre_ioi8O-n.jpg', 'Rotbraun zu hellem Blond', 'Damen', 'galerie', 145, 'DHhre_ioi8O'),
  ('assets/galerie/insta/DHhrahRIGYa-v.jpg', 'assets/galerie/insta/DHhrahRIGYa-n.jpg', 'Helles Blond zu kühlem Aschton', 'Damen', 'galerie', 146, 'DHhrahRIGYa'),
  ('assets/galerie/insta/DHhrXYtIgpH-v.jpg', 'assets/galerie/insta/DHhrXYtIgpH-n.jpg', 'Schwarzes Haar mit Glanz und Locken', 'Damen', 'galerie', 147, 'DHhrXYtIgpH'),
  ('assets/galerie/insta/DHhrLwzoWUL-v.jpg', 'assets/galerie/insta/DHhrLwzoWUL-n.jpg', 'Warmes Blond zu Silbergrau', 'Damen', 'galerie', 148, 'DHhrLwzoWUL'),
  ('assets/galerie/insta/DHhrIdJoQee-v.jpg', 'assets/galerie/insta/DHhrIdJoQee-n.jpg', 'Strapaziertes Blond zu glattem Hellblond', 'Damen', 'galerie', 149, 'DHhrIdJoQee'),
  ('assets/galerie/insta/DHhrBa8NyCb-v.jpg', 'assets/galerie/insta/DHhrBa8NyCb-n.jpg', 'Rosé zu hellem Beigeblond', 'Damen', 'galerie', 150, 'DHhrBa8NyCb'),
  ('assets/galerie/insta/DHhq6LetlLu-v.jpg', 'assets/galerie/insta/DHhq6LetlLu-n.jpg', 'Goldgelb zu kühlem Blond mit Wellen', 'Damen', 'galerie', 151, 'DHhq6LetlLu'),
  ('assets/galerie/insta/DHhq0iFN4h9-v.jpg', 'assets/galerie/insta/DHhq0iFN4h9-n.jpg', 'Kurzhaarschnitt in Silberblond', 'Damen', 'galerie', 152, 'DHhq0iFN4h9'),
  ('assets/galerie/insta/DHhqx3zNoLg-v.jpg', 'assets/galerie/insta/DHhqx3zNoLg-n.jpg', 'Rosé-Blond zu kühlem Aschgrau', 'Damen', 'galerie', 153, 'DHhqx3zNoLg'),
  ('assets/galerie/insta/DHhqu8ptjr2-v.jpg', 'assets/galerie/insta/DHhqu8ptjr2-n.jpg', 'Braun zu kühlem Blond mit Wellen', 'Damen', 'galerie', 154, 'DHhqu8ptjr2'),
  ('assets/galerie/insta/DHhqpL8Nqxx-v.jpg', 'assets/galerie/insta/DHhqpL8Nqxx-n.jpg', 'Helles Blond zu kühlem Aschblond', 'Damen', 'galerie', 155, 'DHhqpL8Nqxx'),
  ('assets/galerie/insta/DHhql8JtBdJ-v.jpg', 'assets/galerie/insta/DHhql8JtBdJ-n.jpg', 'Rosé-Blond zu glattem Silberblond', 'Damen', 'galerie', 156, 'DHhql8JtBdJ'),
  ('assets/galerie/insta/DHhqe3gNNC8-v.jpg', 'assets/galerie/insta/DHhqe3gNNC8-n.jpg', 'Goldblond zu hellen Wellen', 'Damen', 'galerie', 157, 'DHhqe3gNNC8'),
  ('assets/galerie/insta/DHhqYZYNWfm-v.jpg', 'assets/galerie/insta/DHhqYZYNWfm-n.jpg', 'Rosé-Blond zu hellem Silber', 'Damen', 'galerie', 158, 'DHhqYZYNWfm'),
  ('assets/galerie/insta/DHhqPUzND_u-v.jpg', 'assets/galerie/insta/DHhqPUzND_u-n.jpg', 'Goldblond zu kühlen Wellen', 'Damen', 'galerie', 159, 'DHhqPUzND_u')
on conflict (insta_id) do nothing;

insert into public.galerie (url, text, kategorie, sort, insta_id) values
  ('assets/galerie/insta/DemMM-2NeCO.jpg', 'Ladenfront in der Sudetenstraße 69', 'Salon', 100, 'DemMM-2NeCO'),
  ('assets/galerie/insta/Ded9gBoNxHd.jpg', 'Unser Team im Salon', 'Salon', 101, 'Ded9gBoNxHd'),
  ('assets/galerie/insta/DeRLjwQORzj.jpg', 'Glatter Bob in Blond', 'Damen', 102, 'DeRLjwQORzj'),
  ('assets/galerie/insta/Dd592n3OQHn.jpg', 'Von Rot zu zartem Rosé – Schritt für Schritt', 'Damen', 103, 'Dd592n3OQHn'),
  ('assets/galerie/insta/Ddbsu01tVy5.jpg', 'Im Salon', 'Salon', 104, 'Ddbsu01tVy5'),
  ('assets/galerie/insta/DIogJIKN-O3.jpg', 'Skin Fade mit Bart', 'Herren', 105, 'DIogJIKN-O3'),
  ('assets/galerie/insta/DHvqobCNnT6.jpg', 'Langes Haar in kühlem Hellblond', 'Damen', 106, 'DHvqobCNnT6'),
  ('assets/galerie/insta/DHo9rRJNj2o.jpg', 'Sauberer Fade', 'Herren', 107, 'DHo9rRJNj2o'),
  ('assets/galerie/insta/DHj6_bhNOWV.jpg', 'Texturierter Schnitt mit Übergang', 'Herren', 108, 'DHj6_bhNOWV'),
  ('assets/galerie/insta/DHj6qtftNfD.jpg', 'Fade mit Strähnen', 'Herren', 109, 'DHj6qtftNfD'),
  ('assets/galerie/insta/DHj6STTtOrC.jpg', 'Seitenscheitel mit Fade und Bart', 'Herren', 110, 'DHj6STTtOrC'),
  ('assets/galerie/insta/DHj57miNKeP.jpg', 'High Fade mit Locken', 'Herren', 111, 'DHj57miNKeP'),
  ('assets/galerie/insta/DHj5ZFltbJ2.jpg', 'Low Taper Fade', 'Herren', 112, 'DHj5ZFltbJ2'),
  ('assets/galerie/insta/Cgsbk4hthuw.jpg', 'Fade mit Rasurmuster und Bart', 'Herren', 113, 'Cgsbk4hthuw')
on conflict (insta_id) do nothing;

-- Alle bisherigen Beiträge gelten als erledigt
insert into public.insta_log (insta_id, ergebnis) values
  ('DhfXcHFxQUE', 'import'),
  ('Dgw1xCftZCf', 'import'),
  ('DgZlonTRSHd', 'import'),
  ('DgMpWhIROXC', 'import'),
  ('DgFMRbXFWN3', 'import'),
  ('Df951MmOaT3', 'import'),
  ('Df63JVRhR8U', 'import'),
  ('Df4MLQERFZ7', 'import'),
  ('Dfo6Cz0uKl9', 'import'),
  ('Dfbye7aR5pH', 'import'),
  ('De_zc0oO2Uw', 'import'),
  ('De4IqcEuosG', 'import'),
  ('DemMM-2NeCO', 'import'),
  ('Dejyp1uNI0e', 'import'),
  ('Deg328wNr4j', 'import'),
  ('Ded9gBoNxHd', 'import'),
  ('DeRLjwQORzj', 'import'),
  ('DeOZtGsOn5v', 'import'),
  ('Dd84NoTuJCn', 'import'),
  ('Dd592n3OQHn', 'import'),
  ('DdrAmMfNzSy', 'import'),
  ('Ddbsu01tVy5', 'import'),
  ('Db54epDtE7R', 'import'),
  ('Db50j6OsxJY', 'import'),
  ('DbLA0Rwsqe0', 'import'),
  ('DZz9OvSMf_L', 'import'),
  ('DZh3c-eMQW8', 'import'),
  ('DZFH7EYsBRB', 'import'),
  ('DX_tqUxDEIn', 'import'),
  ('DX_q4jVDKkj', 'import'),
  ('DX_ollFjHpA', 'import'),
  ('DWI8kb3jP66', 'import'),
  ('DV1ql6BjHTG', 'import'),
  ('DVeJbStjF4U', 'import'),
  ('DIoiEzAtQ-u', 'import'),
  ('DIogJIKN-O3', 'import'),
  ('DH9TApoN409', 'import'),
  ('DHvqobCNnT6', 'import'),
  ('DHo9rRJNj2o', 'import'),
  ('DHj6_bhNOWV', 'import'),
  ('DHj6qtftNfD', 'import'),
  ('DHj6STTtOrC', 'import'),
  ('DHj57miNKeP', 'import'),
  ('DHj5ZFltbJ2', 'import'),
  ('DHhstu_omfu', 'import'),
  ('DHhsqg7I1Sx', 'import'),
  ('DHhsn31IpGI', 'import'),
  ('DHhsiSOoG92', 'import'),
  ('DHhsPS2o0_d', 'import'),
  ('DHhsNc1oiP8', 'import'),
  ('DHhsLU6oMKi', 'import'),
  ('DHhsGCmo2Ho', 'import'),
  ('DHhsEC0IfWH', 'import'),
  ('DHhsCPQIBii', 'import'),
  ('DHhsALXo9jW', 'import'),
  ('DHhr90mIP67', 'import'),
  ('DHhr551Iuvm', 'import'),
  ('DHhr30HoZxy', 'import'),
  ('DHhrx5Yo0CB', 'import'),
  ('DHhrvaqoBE7', 'import'),
  ('DHhrtTcI5E3', 'import'),
  ('DHhrq_aIIto', 'import'),
  ('DHhrnRoICGU', 'import'),
  ('DHhrk09I-hr', 'import'),
  ('DHhrixVoy3t', 'import'),
  ('DHhre_ioi8O', 'import'),
  ('DHhrahRIGYa', 'import'),
  ('DHhrXYtIgpH', 'import'),
  ('DHhrLwzoWUL', 'import'),
  ('DHhrIdJoQee', 'import'),
  ('DHhrBa8NyCb', 'import'),
  ('DHhq6LetlLu', 'import'),
  ('DHhq0iFN4h9', 'import'),
  ('DHhqx3zNoLg', 'import'),
  ('DHhqu8ptjr2', 'import'),
  ('DHhqpL8Nqxx', 'import'),
  ('DHhql8JtBdJ', 'import'),
  ('DHhqe3gNNC8', 'import'),
  ('DHhqYZYNWfm', 'import'),
  ('DHhqPUzND_u', 'import'),
  ('Cgsbk4hthuw', 'import'),
  ('DgFOBkZhc2s', 'video'),
  ('DgAanTlOupb', 'video'),
  ('DUDqbKPDJFF', 'video'),
  ('DPok4jDjE7Q', 'video'),
  ('DKYPGcKI-8r', 'video'),
  ('DHpHzOfNvvO', 'video'),
  ('DHpHnYONMVf', 'video'),
  ('DHhtIBLIvl5', 'video')
on conflict (insta_id) do nothing;
