#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p247; B=$HOME/p247-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
mkdir -p $W
sudo grep -q "HKSHP247" $V/reserve7.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $V/reserve7.js > $W/reserve7.js
python3 $S/p247-patch.py $W/reserve7.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/reserve7.js ] || sudo cp -p $V/reserve7.js $B/reserve7.js
sudo cp $W/reserve7.js $V/reserve7.js; sudo chown www-data:www-data $V/reserve7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P247-DEPLOYED
