#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p32; B=$HOME/p32-bak; C=$A/custom/Espo/Custom
FILES="client/custom/src/hk-badge.js"
for f in $FILES; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
for f in $FILES; do mkdir -p "$B/$(dirname $f)"; [ -f "$B/$f" ] || sudo cp -p "$A/$f" "$B/$f"; done
sudo APP=$A python3 $S/patch_p32.py
sudo chown -R www-data:www-data $C $A/client/custom/src
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P32-DEPLOYED
