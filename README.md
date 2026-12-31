# SR.BOSS Hair Artist by Evren, Kaufbeuren – Website (GRUND WEB)

Statische One-Page-Website: `index.html`, `style.css`, `script.js` + `impressum.html`, `datenschutz.html`.
**Status: Entwurf** (Dez. 2026), Infos aus dem Instagram-Profil @sr.boss.hair.artist.
Vorschau: https://jg139725.github.io/sr-boss-hair/ – solange Entwurf: `noindex` in `index.html` (vor dem Livegang entfernen).

**Livegang:** Checkliste in `LIVEGANG.md`, Upload-Paket mit `python3 paket.py www.beispiel.de` oder Doppelklick auf `Livegang.command`.

## Bekannt
- Sudetenstr. 69, 87600 Kaufbeuren · Tel. 08341 7150061 · Mo–Sa 09–18 Uhr · Damen & Herren · Lisap Milano

## Noch offen (vom Kunden)
- E-Mail und Eintragung Handwerksrolle → `impressum.html` (Inhaberin + Steuernummer eingetragen)
- Logo als Originaldatei (Startbereich nutzt `assets/img/logo.jpg`, aus Instagram ausgeschnitten; Nav/Favicon: eigenes SVG `assets/logo.svg`)
- Fotos in voller Auflösung (aktuell aus Instagram-Posts) + Einverständnis der abgebildeten Personen (Team-Foto, Herren-Foto)
- Klären, ob `salon-innen.jpg` (aus Post vom 19.11.) der echte Salon oder eine Visualisierung ist

## Fotos (Stand: aus den Instagram-Posts des Salons, Dez. 2026)
- Startbereich-Hintergrund + Galerie: `salon-innen.jpg`, `aussen.jpg`, `salon-lounge.jpg`, `herren.jpg`
- Salon-Abschnitt: `team.jpg`
- Vorher/Nachher: `vorher-1.jpg` / `nachher-1.jpg` … bis `-3` (gleich große Paare, sonst verrutscht der Regler)
Bessere Versionen einfach unter gleichem Namen ersetzen.

## Öffnungszeiten ändern
In `index.html` (`#hoursList`) **und** `script.js` (`OPENING_HOURS`).

## Updates & Browser-Cache
Nach Änderungen an CSS/JS die Versionsnummer `?v=…` in allen HTML-Dateien erhöhen.

## Galerie (galerie.html)
Neues Bild: Datei nach `assets/galerie/` legen und in `assets/galerie/bilder.js` eine Zeile oben ergänzen:
`{ datei: "name.jpg", text: "Beschreibung", kategorie: "Damen" },`
Kategorien = Filter-Buttons (Damen, Herren, Farbe, Salon). Geht auch direkt im GitHub-Webinterface (Datei hochladen + bilder.js bearbeiten).

## Galerie-Verwaltung (admin.html, Supabase)
- Login, Passwort vergessen, Galerie-Bilder und Vorher/Nachher-Paare hochladen/sortieren/löschen unter `/admin.html`.
- Einrichtung: `supabase/setup.sql` im SQL-Editor ausführen, Admin-E-Mail in `public.admins` eintragen,
  Benutzer unter Authentication → Users → Add user (Passwort setzen, Auto Confirm).
- Authentication → URL Configuration: Site URL + Redirect URL `https://jg139725.github.io/sr-boss-hair/admin.html`.
- Project URL + Publishable Key in `assets/sb.js` eintragen.
- Automatischer Instagram-Abgleich mit Bilderkennung: siehe `supabase/INSTAGRAM.md`.
- Ohne Supabase nutzt die Galerie `assets/galerie/bilder.js` als Rückfall.
