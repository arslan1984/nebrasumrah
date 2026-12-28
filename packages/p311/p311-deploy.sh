#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p311; B=$HOME/p311-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/reserve7.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKGR307" $F || { echo "STOP: run p307 first (needs the Group Reservation renaming). Nothing changed."; exit 1; }
sudo grep -q "HKGN311" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/reserve7.js
python3 $S/p311-patch.py $W/reserve7.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/reserve7.js ] || sudo cp -p $F $B/reserve7.js
sudo cp $W/reserve7.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P311-DEPLOYED
