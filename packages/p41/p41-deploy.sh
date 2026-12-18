#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p41; B=$HOME/p41-bak
F1=custom/Espo/Custom/Classes/HotelKurki/Umrah/CustomRates.php
F2=client/custom/src/hk-login2.js
for f in $F1 $F2; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
for f in $F1 $F2; do mkdir -p "$B/$(dirname $f)"; [ -f "$B/$f" ] || sudo cp -p "$A/$f" "$B/$f"; done
sudo APP=$A python3 $S/patch_p41.py
sudo php -l $A/$F1
sudo chown www-data:www-data $A/$F1 $A/$F2
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P41-DEPLOYED
