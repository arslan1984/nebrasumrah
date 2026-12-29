#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p337; B=$HOME/p337-bak; W=$B/w
C=$A/client/custom/src; V=$C/views/c-package-booking; M=$C/hk-grlock.js; RS=$V/reserve7.js; CF=$V/confirm7.js
for f in $M $RS $CF; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKHO334" $RS || { echo "STOP: p334 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO324" $RS || { echo "STOP: p324 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO337" $RS && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $M > $W/hk-grlock.js; sudo cat $RS > $W/reserve7.js; sudo cat $CF > $W/confirm7.js
python3 $S/p337-patch.py lock $W/hk-grlock.js || { echo "STOP: module patch failed. Nothing changed."; exit 1; }
python3 $S/p337-patch.py reserve $W/reserve7.js || { echo "STOP: passenger screen patch failed. Nothing changed."; exit 1; }
python3 $S/p337-patch.py confirm $W/confirm7.js || { echo "STOP: hold page patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-grlock.js ] || sudo cp -p $M $B/hk-grlock.js; [ -f $B/reserve7.js ] || sudo cp -p $RS $B/reserve7.js; [ -f $B/confirm7.js ] || sudo cp -p $CF $B/confirm7.js
sudo cp $W/hk-grlock.js $M; sudo cp $W/reserve7.js $RS; sudo cp $W/confirm7.js $CF; sudo chown www-data:www-data $M $RS $CF
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P337-DEPLOYED
