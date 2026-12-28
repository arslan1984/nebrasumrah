#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p316; B=$HOME/p316-bak; W=$B/w
V=$A/client/custom/src/views; L=$V/c-package/live9.js; RS=$V/c-package-booking/reserve7.js
for f in $L $RS; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKGS315" $RS || { echo "STOP: p315 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGS316" $RS && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/live9.js; sudo cat $RS > $W/reserve7.js
python3 $S/p316-patch.py live $W/live9.js || { echo "STOP: packages page patch failed. Nothing changed."; exit 1; }
python3 $S/p316-patch.py reserve $W/reserve7.js || { echo "STOP: hold screen patch failed. Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $L $B/live9.js; [ -f $B/reserve7.js ] || sudo cp -p $RS $B/reserve7.js
sudo cp $W/live9.js $L; sudo cp $W/reserve7.js $RS; sudo chown www-data:www-data $L $RS
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P316-DEPLOYED
