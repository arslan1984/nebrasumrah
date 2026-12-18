#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p57; B=$HOME/p57-bak
F=client/custom/src/views/c-rate-card/list.js; R=custom/Espo/Custom/Resources/routes.json
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/list.js" ] || sudo cp -p "$A/$F" "$B/list.js"; [ -f "$B/routes.json" ] || sudo cp -p "$A/$R" "$B/routes.json"
sudo cp $S/php/HkRateUse.php $A/custom/Espo/Custom/Api/HkRateUse.php
sudo APP=$A python3 $S/patch_p57.py
sudo chown www-data:www-data $A/custom/Espo/Custom/Api/HkRateUse.php "$A/$F" "$A/$R"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P57-DEPLOYED
