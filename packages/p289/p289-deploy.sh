#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p289; B=$HOME/p289-bak; W=$B/w
L=$A/client/custom/src/views/c-package-booking/tba1.js
sudo test -f $L || { echo "STOP: $L not found. Nothing changed."; exit 1; }
sudo grep -q "HKTBA289" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $L > $W/tba1.js
python3 $S/p289-patch.py $W/tba1.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/tba1.js ] || sudo cp -p $L $B/tba1.js
sudo cp $W/tba1.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P289-DEPLOYED
