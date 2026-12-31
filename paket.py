#!/usr/bin/env python3
"""Baut aus dem Projekt ein fertiges Upload-Paket:  python3 paket.py www.beispiel.de

Nötig ist nur die Domain. Ohne E-Mail in livegang.json wird info@DOMAIN eingesetzt.
Ohne Domain entsteht ein VORSCHAU-Paket, das für Google gesperrt bleibt.
Ergebnis: Ordner upload/ und eine ZIP-Datei. Die Projektdateien bleiben unverändert.
"""
import datetime, html, json, re, shutil, sys, zipfile
from pathlib import Path

HIER = Path(__file__).resolve().parent
ZIEL = HIER / "upload"
SEITEN = ["index.html", "team.html", "galerie.html", "impressum.html", "datenschutz.html", "admin.html"]
DATEIEN = SEITEN + ["style.css", "script.js", "galerie.js", "admin.js"]
FUER_GOOGLE = ["index.html", "team.html", "galerie.html"]

a = json.loads((HIER / "livegang.json").read_text(encoding="utf-8"))
wert = lambda k: str(a.get(k) or "").strip()
domain = re.sub(r"^https?://", "", (sys.argv[1] if len(sys.argv) > 1 else wert("domain")).strip().lower()).strip("/")
if not re.fullmatch(r"([a-z0-9-]+\.)+[a-z]{2,}", domain):
    if domain: sys.exit(f"Die Domain „{domain}“ ist ungültig. Beispiel: www.beispiel.de")
live = bool(domain)
email = wert("email") or (f"info@{domain.removeprefix('www.')}" if live else "")
if email and not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email): sys.exit(f"Die E-Mail-Adresse „{email}“ ist ungültig.")
github = wert("hosting") == "github"
hoster = wert("hoster") or "einem externen Webhosting-Anbieter"


def ersetze(text, alt, neu, datei):
    if text.count(alt) != 1: sys.exit(f"{datei}: Stelle nicht eindeutig gefunden: {alt[:50]}")
    return text.replace(alt, neu)


if ZIEL.exists(): shutil.rmtree(ZIEL)
ZIEL.mkdir()
for d in DATEIEN: shutil.copy2(HIER / d, ZIEL / d)
shutil.copytree(HIER / "assets", ZIEL / "assets", ignore=shutil.ignore_patterns(".DS_Store"))
if github:  # GitHub Pages: eigene Domain über CNAME, https und 404 kommen von GitHub
    (ZIEL / ".nojekyll").write_text("")
    if live: (ZIEL / "CNAME").write_text(domain + "\n")
else: shutil.copy2(HIER / ".htaccess.vorlage", ZIEL / ".htaccess")

hinweise = []
for name in SEITEN:
    p = ZIEL / name
    t = p.read_text(encoding="utf-8")
    if name == "impressum.html":
        if email:
            m = html.escape(email)
            t = ersetze(t, "E-Mail: [folgt]", f'E-Mail: <a href="mailto:{m}">{m}</a>', name)
        if wert("handwerksrolle"):
            t = ersetze(t, "<br>Berufsrechtliche", "<br>Eintragung in der Handwerksrolle: " + html.escape(wert("handwerksrolle")) + "<br>Berufsrechtliche", name)
    if name == "datenschutz.html":
        if (live or wert("hoster")) and not github:
            t, n = re.subn(r"Diese Website wird bei GitHub Pages \(.*?\) gehostet\.(?: Dabei können Daten in die USA übertragen werden\.)?", lambda _: f"Diese Website wird bei {html.escape(hoster)} gehostet.", t)
            if n != 1: sys.exit("datenschutz.html: Hosting-Absatz nicht gefunden")
        if email:
            t = ersetze(t, "Telefon 08341 7150061</p>", f"Telefon 08341 7150061, E-Mail {html.escape(email)}</p>", name)
    if name == "team.html":
        karten = re.findall(r'\s*<article class="member">.*?</article>', t, re.S)
        for k in karten:
            if "Name folgt" in k: t = t.replace(k, "", 1)
            elif "Foto folgt" in k: t = t.replace(k, re.sub(r'\s*<div class="photo"><span class="photo-ph">Foto folgt</span></div>', "", k), 1)
        if any("Name folgt" in k for k in karten):  # weniger Karten: mittig ausrichten
            t = ersetze(t, '<div class="team-grid">', '<div class="team-grid" style="grid-template-columns: repeat(auto-fit, minmax(240px, 340px)); justify-content: center">', name)
        if any("folgt" in k for k in karten): hinweise.append("Team-Karten ohne Namen oder Foto wurden im Paket ausgeblendet.")
    # Interne Notizen gehören nicht auf die veröffentlichte Seite
    t = re.sub(r"[ \t]*<!--.*?-->\n?", "", t, flags=re.S)
    if name in FUER_GOOGLE and live:
        t = ersetze(t, '  <meta name="robots" content="noindex">\n', "", name)
    if name in FUER_GOOGLE and domain:
        url = f"https://{domain}/" + ("" if name == "index.html" else name)
        titel = re.search(r"<title>(.*?)</title>", t)[1]
        text = re.search(r'<meta name="description" content="(.*?)">', t)[1]
        t = ersetze(t, "</head>", f'''  <link rel="canonical" href="{url}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="de_DE">
  <meta property="og:url" content="{url}">
  <meta property="og:title" content="{titel}">
  <meta property="og:description" content="{text}">
  <meta property="og:image" content="https://{domain}/assets/img/aussen.jpg">
</head>''', name)
    p.write_text(t, encoding="utf-8")
    if live and name != "admin.html" and re.search(r"\[folgt\]|(Name|Foto|Schwerpunkt) folgt", t): sys.exit(f"{name}: enthält noch einen Platzhalter.")

(ZIEL / "404.html").write_text('''<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Seite nicht gefunden – SR.BOSS Hair Artist</title>
  <meta name="robots" content="noindex">
  <link rel="icon" href="/assets/logo.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/style.css">
</head>
<body>
<main class="container legal">
  <h1>Seite nicht gefunden</h1>
  <p>Diese Seite gibt es nicht oder nicht mehr.</p>
  <p><a href="/" class="btn btn-gold">Zur Startseite</a></p>
</main>
</body>
</html>
''', encoding="utf-8")
if live:
    heute = datetime.date.today().isoformat()
    urls = "".join(f"  <url><loc>https://{domain}/{'' if n == 'index.html' else n}</loc><lastmod>{heute}</lastmod></url>\n" for n in FUER_GOOGLE)
    (ZIEL / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n', encoding="utf-8")
    (ZIEL / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: https://{domain}/sitemap.xml\n", encoding="utf-8")

# Prüfen, ob alle verlinkten Dateien im Paket sind
for name in SEITEN:
    for ref in re.findall(r'(?:src|href)="([^"]+)"', (ZIEL / name).read_text(encoding="utf-8")):
        if re.match(r"[a-z]+:|#", ref): continue
        if not (ZIEL / re.split(r"[?#]", ref)[0]).exists(): sys.exit(f"{name}: Datei fehlt im Paket: {ref}")

for alt in HIER.glob("sr-boss-hair-*.zip"): alt.unlink()
zipname = HIER / f"sr-boss-hair-{'LIVE' if live else 'VORSCHAU'}.zip"
with zipfile.ZipFile(zipname, "w", zipfile.ZIP_DEFLATED) as z:
    for f in sorted(ZIEL.rglob("*")):
        if f.is_file(): z.write(f, f.relative_to(ZIEL))
print(f"{zipname.name}: {zipname.stat().st_size / 1e6:.1f} MB, {len(zipfile.ZipFile(zipname).namelist())} Dateien")
for h in hinweise: print("Hinweis:", h)
if live:
    print(f"""LIVE-Paket für https://{domain} fertig. {'Live schalten: ./github-live.sh' if github else 'Inhalt von upload/ auf den Webspace laden.'}
Im Impressum steht: {email}  (dieses Postfach muss es geben und es muss gelesen werden!)
In Supabase eintragen: Site URL und Redirect URL  https://{domain}/admin.html""")
else: print("Nur VORSCHAU (für Google gesperrt). Für das LIVE-Paket:  python3 paket.py www.beispiel.de")
