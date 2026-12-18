#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p64; B=$HOME/p64-bak; CJ=$A/client/custom/src
L=client/custom/src/views/c-rate-card/list.js; X=client/custom/src/views/exchange-rate/index.js; P=custom/Espo/Custom/Api/HkAlert.php
for f in $L $X $P client/custom/src/hk-alert.js; do sudo test -f "$A/$f" || { echo "MISSING $f - install p62/p63 first, nothing changed"; exit 1; }; done
mkdir -p "$B"; for f in $L $X $P client/custom/src/hk-alert.js; do [ -f "$B/$(basename $f)" ] || sudo cp -p "$A/$f" "$B/$(basename $f)"; done
sudo cp $S/HkAlert.php $A/$P; sudo cp $S/hk-alert.js $CJ/hk-alert.js
sudo APP=$A python3 $S/patch_p64.py
sudo chown www-data:www-data $A/$P $CJ/hk-alert.js $A/$L $A/$X
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P64-DEPLOYED
