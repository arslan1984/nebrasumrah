#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p317; B=$HOME/p317-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking; RS=$V/reserve7.js; CF=$V/confirm7.js
for f in $RS $CF; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKGS316" $CF || { echo "STOP: p316 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGS317" $CF && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $RS > $W/reserve7.js; sudo cat $CF > $W/confirm7.js
python3 $S/p317-patch.py reserve $W/reserve7.js || { echo "STOP: passenger screen patch failed. Nothing changed."; exit 1; }
python3 $S/p317-patch.py confirm $W/confirm7.js || { echo "STOP: hold page patch failed. Nothing changed."; exit 1; }
[ -f $B/reserve7.js ] || sudo cp -p $RS $B/reserve7.js; [ -f $B/confirm7.js ] || sudo cp -p $CF $B/confirm7.js
sudo cp $W/reserve7.js $RS; sudo cp $W/confirm7.js $CF; sudo chown www-data:www-data $RS $CF
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P317-DEPLOYED
