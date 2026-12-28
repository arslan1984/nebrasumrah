#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p293; B=$HOME/p293-bak; W=$B/w
L=$A/client/custom/src/views/c-package/live9.js
sudo test -f $L || { echo "STOP: $L not found. Nothing changed."; exit 1; }
sudo grep -q "HKTBA292" $L || { echo "STOP: run p292 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA293" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/live9.js
python3 $S/p293-patch.py $W/live9.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $L $B/live9.js
sudo cp $W/live9.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P293-DEPLOYED
