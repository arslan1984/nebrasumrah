#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p33; B=$HOME/p33-bak
FILES="client/custom/src/hk-badge.js client/custom/src/views/lead/detail.js"
for f in $FILES; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
for f in $FILES; do mkdir -p "$B/$(dirname $f)"; [ -f "$B/$f" ] || sudo cp -p "$A/$f" "$B/$f"; done
sudo APP=$A python3 $S/patch_p33.py
sudo chown -R www-data:www-data $A/client/custom/src
if [ ! -f $B/removed.json ]; then
  sudo -u www-data php $S/cleanup.php $B/removed.json "WEBSITE WB-261201-4EC63"
  sudo chmod 600 $B/removed.json 2>/dev/null || true
fi
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P33-DEPLOYED
