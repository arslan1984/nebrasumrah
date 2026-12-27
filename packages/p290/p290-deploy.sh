#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p290; B=$HOME/p290-bak; W=$B/w
L=$A/client/custom/src/hk-agenthome.js
sudo test -f $L || { echo "STOP: $L not found. Nothing changed."; exit 1; }
sudo grep -q "HKAH290" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $L > $W/hk-agenthome.js
python3 $S/p290-patch.py $W/hk-agenthome.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-agenthome.js ] || sudo cp -p $L $B/hk-agenthome.js
sudo cp $W/hk-agenthome.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P290-DEPLOYED
