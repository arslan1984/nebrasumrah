#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p454; B=$HOME/p454-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/reserve7.js
sudo test -f $F || { echo "STOP: reserve7.js not found. Nothing changed."; exit 1; }
sudo grep -q "HKQG454" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKQB453" $F || { echo "STOP: p453 is not installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F > $W/x
python3 $S/p454-patch.py $W/x || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/js.bak ] || sudo cp -p $F $B/js.bak
sudo cp $W/x $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P454-DEPLOYED
