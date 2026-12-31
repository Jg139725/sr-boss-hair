#!/bin/bash
# Doppelklick: fragt nach der Domain und baut das fertige Upload-Paket.
cd "$(dirname "$0")" || exit 1
read -r -p "Domain eingeben (z. B. www.beispiel.de): " DOMAIN
[ -z "$DOMAIN" ] && { echo "Keine Domain eingegeben, nichts geändert."; exit 1; }
python3 paket.py "$DOMAIN" && { [ -n "$NUR_TEST" ] || open upload; }
