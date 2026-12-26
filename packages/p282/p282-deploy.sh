#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p282; B=$HOME/p282-bak; W=$B/w
L=$A/client/custom/src/views/c-package/live9.js
sudo test -f $L || { echo "STOP: $L not found. Nothing changed."; exit 1; }
sudo grep -q "HKTBA281" $L || { echo "STOP: run p281 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA282" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $L > $W/live9.js
python3 $S/p282-patch.py $W/live9.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $L $B/live9.js
sudo cp $W/live9.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P282-DEPLOYED
