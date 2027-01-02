#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p477; B=$HOME/p477-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/receipt6.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKUI477" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKUD476" $F || { echo "STOP: p476 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F > $W/r6.js
python3 $S/p477-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
[ -f $B/r6.bak ] || sudo cp -p $F $B/r6.bak
sudo cp $W/r6.js $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P477-DEPLOYED
