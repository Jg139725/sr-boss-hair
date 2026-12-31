# Livegang – Checkliste

## 1. Paket bauen – nur die Domain ist nötig
`Livegang.command` doppelklicken und die Domain eingeben (oder `python3 paket.py www.beispiel.de`).
Danach liegt die fertige Website in `upload/` und als `sr-boss-hair-LIVE.zip` daneben.

Automatisch erledigt: Domain, E-Mail und Hosting-Text eintragen, Google-Sperre entfernen, leere Team-Karten ausblenden,
Sitemap, robots.txt, Fehlerseite und https-Weiterleitung.

- [ ] **Postfach `info@DOMAIN` beim Hoster anlegen.** Diese Adresse steht im Impressum und muss funktionieren.
      Andere Adresse gewünscht? Vorher in `livegang.json` bei `email` eintragen.

Optional in `livegang.json`: `hoster` (Name und Anschrift, sonst steht allgemein „externer Webhosting-Anbieter“ da)
und `handwerksrolle` (Eintragung, sonst fehlt die Zeile einfach).

## 2. Vor dem Start klären
- [ ] Verträge zur Auftragsverarbeitung mit Webhoster und Supabase abschließen
- [ ] Impressum und Datenschutzerklärung einmal prüfen lassen (Texte sind nicht anwaltlich geprüft)
- [ ] USt-IdNr. oder Wirtschafts-IdNr. vorhanden? Dann muss sie ins Impressum
- [ ] Ist `salon-innen.jpg` der echte Salon? Stimmt die Facebook-Adresse `facebook.com/sr.boss.hair.artist`?
- [ ] Einverständnis der abgebildeten Personen schriftlich, beim Minderjährigen von den Eltern

## 3. Kann später kommen
- [ ] Teamfotos und Namen, Logo als Originaldatei
- [ ] Automatischer Instagram-Abgleich (`supabase/INSTAGRAM.md`)

## 4. Hochladen
- [ ] SSL-Zertifikat beim Hoster aktivieren (**vorher**, sonst zeigt die https-Weiterleitung eine Warnung)
- [ ] **Inhalt** von `upload/` (nicht den Ordner selbst) in das Hauptverzeichnis der Domain laden, per FTP oder Dateimanager
- [ ] Auch die versteckte Datei `.htaccess` mitnehmen (am Mac im Finder einblenden: Cmd + Shift + Punkt)

## 5. Supabase umstellen
- [ ] Authentication → URL Configuration: Site URL und Redirect URL auf `https://DOMAIN/admin.html`. Sonst führt „Passwort vergessen“ auf die alte Adresse
- [ ] Zugänge für Evren und Gözde anlegen (siehe README)
- [ ] Falls der Instagram-Abgleich genutzt wird: Secret `WEBSITE_URL` = `https://DOMAIN` (siehe `supabase/INSTAGRAM.md`)

## 6. Nach dem Hochladen testen
- [ ] Startseite, Galerie, Team, Impressum, Datenschutz auf Handy und Computer
- [ ] `http://DOMAIN` leitet auf `https://` um, eine falsche Adresse zeigt „Seite nicht gefunden“
- [ ] Terminformular: Text wird kopiert, Instagram öffnet sich
- [ ] Admin-Login, Testbild hochladen und löschen, „Passwort vergessen“
- [ ] Domain in der Google Search Console anmelden, `sitemap.xml` einreichen; Adresse im Google-Unternehmensprofil und auf Instagram eintragen
- [ ] Alte Vorschau auf GitHub Pages abschalten, sobald alles läuft

## Spätere Änderungen
Bilder pflegt der Salon in der Verwaltung, dafür ist kein neuer Upload nötig. Bei Änderungen an Texten oder Design:
Projektdateien ändern, Paket mit der Domain neu bauen, Inhalt von `upload/` erneut hochladen.
