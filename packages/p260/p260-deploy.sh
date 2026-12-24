#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p260; B=$HOME/p260-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/queue1.js
mkdir -p $W
sudo grep -q "HKQAL260" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $F > $W/queue1.js
python3 $S/p260-patch.py $W/queue1.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/queue1.js ] || sudo cp -p $F $B/queue1.js
sudo cp $W/queue1.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P260-DEPLOYED
