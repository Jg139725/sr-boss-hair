# Livegang – Checkliste

## 1. Vom Salon besorgen
- [ ] E-Mail-Adresse
- [ ] Angabe zur Eintragung in der Handwerksrolle
- [ ] USt-IdNr., falls vorhanden (Impressum; bisher steht dort die Steuernummer)
- [ ] Einverständnis der abgebildeten Personen, am besten schriftlich. Beim zurückgehaltenen Kinderfoto: Eltern
- [ ] Bestätigen: Ist `salon-innen.jpg` der echte Salon oder eine Visualisierung?
- [ ] Bestätigen: Stimmt die Facebook-Adresse `facebook.com/sr.boss.hair.artist`?
- [ ] Gewünschte Domain
- [ ] Optional: Teamfotos und Namen, Logo als Originaldatei

## 2. Rechtliches
- [ ] Datenschutzerklärung prüfen lassen oder mit einem Generator (z. B. eRecht24) abgleichen
- [ ] Verträge zur Auftragsverarbeitung abschließen: Webhoster und Supabase. Die Datenschutzerklärung sagt bereits, dass der mit Supabase besteht!

## 3. Paket bauen
1. Angaben in `livegang.json` eintragen, zum Beispiel:
   ```json
   {
     "domain": "www.beispiel.de",
     "email": "info@beispiel.de",
     "handwerksrolle": "Handwerkskammer für Schwaben, Nr. …",
     "hoster": "Name GmbH, Straße 1, 12345 Ort",
     "datenschutz_geprueft": true
   }
   ```
2. `python3 paket.py` ausführen.
3. Fehlt noch etwas, entsteht nur `sr-boss-hair-VORSCHAU.zip` (für Google gesperrt). Sonst entsteht `sr-boss-hair-LIVE.zip`.

Das Skript trägt Impressum, Hoster und Domain ein, entfernt die Google-Sperre, blendet leere Team-Karten aus
und ergänzt Sitemap, robots.txt, Fehlerseite und https-Weiterleitung. Die Projektdateien bleiben unverändert.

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
Projektdateien ändern, `python3 paket.py` ausführen, Inhalt von `upload/` erneut hochladen.
