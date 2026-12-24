#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p253; B=$HOME/p253-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
mkdir -p $W
sudo grep -q "HKSHP253" $V/confirm7.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $V/confirm7.js > $W/confirm7.js
python3 $S/p253-patch.py $W/confirm7.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/confirm7.js ] || sudo cp -p $V/confirm7.js $B/confirm7.js
sudo cp $W/confirm7.js $V/confirm7.js; sudo chown www-data:www-data $V/confirm7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P253-DEPLOYED
