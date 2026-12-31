#!/bin/bash
# Schaltet die Website auf GitHub Pages mit eigener Domain live:  ./github-live.sh
# Ohne "--ja" wird nur geprüft und nichts veröffentlicht.
set -euo pipefail
cd "$(dirname "$0")"
REPO="Jg139725/sr-boss-hair"
python3 paket.py
[ -f upload/CNAME ] || { echo "Abbruch: Domain oder \"hosting\": \"github\" fehlt in livegang.json."; exit 1; }
DOMAIN=$(cat upload/CNAME)
SOLL="185.199.108.153 185.199.109.153 185.199.110.153 185.199.111.153"
IST=$(dig +short A "$DOMAIN" | sort | xargs)
# OHNE_DNS=1: Domain zuerst bei GitHub reservieren, DNS direkt danach umstellen
if [ -z "${OHNE_DNS:-}" ] && [ "$IST" != "$SOLL" ]; then
  echo "Noch nicht bereit: $DOMAIN zeigt auf \"${IST:-nichts}\"."
  echo "Bei IONOS (Domains > DNS) diese A-Records für @ eintragen: $SOLL"
  echo "Dazu CNAME für www: jg139725.github.io   (MX-Einträge für die Mail nicht ändern!)"
  exit 1
fi
[ "${1:-}" = "--ja" ] || { echo "Alles bereit. Live schalten mit: ./github-live.sh --ja"; exit 0; }

# Inhalt von upload/ als eigenen Zweig gh-pages veröffentlichen, main bleibt unberührt
export GIT_INDEX_FILE; GIT_INDEX_FILE=$(mktemp -u)
git --work-tree=upload add -A -f .
TREE=$(git write-tree); rm -f "$GIT_INDEX_FILE"; unset GIT_INDEX_FILE
ALT=$(git ls-remote origin refs/heads/gh-pages | cut -f1)
[ -z "$ALT" ] || git fetch -q origin gh-pages
COMMIT=$(git commit-tree "$TREE" ${ALT:+-p "$ALT"} -m "Website $DOMAIN veröffentlicht")
git push -q origin "$COMMIT:refs/heads/gh-pages"
[ -z "${NUR_TEST:-}" ] || { echo "Test: Zweig gh-pages erstellt"; exit 0; }
gh api -X PUT "repos/$REPO/pages" -f cname="$DOMAIN" -f "source[branch]=gh-pages" -f "source[path]=/"
echo "Live geschaltet: http://$DOMAIN  – https einschalten, sobald GitHub das Zertifikat erstellt hat:"
echo "gh api -X PUT repos/$REPO/pages -F https_enforced=true"
