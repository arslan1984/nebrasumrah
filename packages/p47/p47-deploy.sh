#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p47; B=$HOME/p47-bak
F=client/custom/src/hk-agenthome.js; V=client/custom/src/views/c-agent-ledger/list.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B/$(dirname $F)" "$B/$(dirname $V)"
[ -f "$B/$F" ] || sudo cp -p "$A/$F" "$B/$F"
[ -f "$B/$V" ] || sudo cp -p "$A/$V" "$B/$V"
sudo APP=$A python3 $S/patch_p47.py
sudo cp "$S/src/list.js" "$A/$V"
sudo chown www-data:www-data "$A/$F" "$A/$V"
# nginx: find the file that holds the agent-login rule
N=$(sudo grep -l "umrah-packages|agent-login" /etc/nginx/sites-enabled/* | head -1)
[ -n "$N" ] || { echo "NGINX FILE NOT FOUND"; exit 1; }
[ -f "$B/nginx.orig" ] || sudo cp -p "$N" "$B/nginx.orig"
echo "$N" > "$B/nginx.path"
sudo python3 $S/nginx47.py "$N"
if ! sudo nginx -t; then echo "NGINX TEST FAILED - restoring"; sudo cp -p "$B/nginx.orig" "$N"; exit 1; fi
sudo systemctl reload nginx
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P47-DEPLOYED
