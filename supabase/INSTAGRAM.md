# Instagram-Abgleich

Neue Bilder von @sr.boss.hair.artist kommen automatisch in die Galerie. Stündlich passiert Folgendes:

1. `insta-sync` fragt über die offizielle Instagram-Schnittstelle nach neuen Beiträgen (Videos werden übergangen).
2. Claude (`claude-opus-5-6`) erkennt: Vorher/Nachher, Einzelbild oder Werbung · Damen, Herren oder Salon (nach Frisur) · Bildunterschrift.
3. Vorher/Nachher-Collagen werden in zwei Bilder geschnitten und erscheinen mit Schieberegler in der Galerie.
4. Unsichere Ergebnisse und Bilder, auf denen Minderjährige zu sehen sein könnten, warten in `admin.html` auf „Freigeben“.
   Werbung und Hinweise werden übersprungen. In der Verwaltung gelöschte Bilder kommen nicht zurück.

Pro Aufruf wird ein Bild verarbeitet, bei Fehlern gibt es bis zu drei Versuche. Protokoll: Tabelle `insta_log`.

## Einrichten
1. SQL-Editor: `instagram.sql` ausführen (trägt auch die 74 vorhandenen Einträge ein).
2. Instagram-Konto des Salons auf **Business** oder **Creator** umstellen. Auf developers.facebook.com eine App vom Typ
   Business anlegen → Instagram → API setup with Instagram business login → **Generate token** (Anmeldung durch den Salon).
   Der Token gilt 60 Tage und wird von der Funktion wöchentlich verlängert.
3. Auf platform.claude.com einen API-Schlüssel anlegen, am besten mit Ausgabenlimit (geschätzt 2–3 Cent pro Bild).
   Claude Opus 5.6 speichert Anfragen 30 Tage.
4. Supabase → Edge Functions → Secrets: `INSTAGRAM_TOKEN` und `ANTHROPIC_API_KEY` eintragen. **Nie ins Repo schreiben.**
5. Funktion hochladen: `npx supabase login`, danach `npx supabase functions deploy insta-sync --project-ref sbnlipedesqxpehxxxlq`
6. SQL-Editor: `instagram-cron.sql` ausführen. In `admin.html` lässt sich der Abgleich auch sofort starten.
7. Datenschutzerklärung ergänzen (Textvorschlag, bitte prüfen lassen):
   „Bilder von unserem Instagram-Profil übernehmen wir automatisch in die Galerie. Zur Einordnung (z. B. Damen, Herren,
   Vorher/Nachher) werden sie an Anthropic (USA) übermittelt und dort automatisiert ausgewertet. Eine Identifizierung
   von Personen findet nicht statt.“

Zieht die Website auf eine eigene Domain um: zusätzlich das Secret `WEBSITE_URL` eintragen, z. B. `https://www.beispiel.de`.
