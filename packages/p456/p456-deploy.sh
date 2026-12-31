#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p456; B=$HOME/p456-bak; W=$B/w; F=$A/client/custom/src/hk-grlock.js
sudo test -f $F || { echo "STOP: hk-grlock.js not found. Nothing changed."; exit 1; }
sudo grep -q "HKQV456" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F > $W/x
python3 $S/p456-patch.py $W/x || { echo "STOP: patch failed (the file differs from what was expected). Nothing changed."; exit 1; }
[ -f $B/js.bak ] || sudo cp -p $F $B/js.bak
sudo cp $W/x $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P456-DEPLOYED
