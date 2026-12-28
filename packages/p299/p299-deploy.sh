#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p299; B=$HOME/p299-bak; W=$B/w
C=$A/client/custom/src/views/c-package-booking/confirm7.js
sudo test -f $C || { echo "STOP: $C not found. Nothing changed."; exit 1; }
sudo grep -q "HKTBA298" $C || { echo "STOP: run p298 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA299" $C && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $C > $W/confirm7.js
python3 $S/p299-patch.py $W/confirm7.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/confirm7.js ] || sudo cp -p $C $B/confirm7.js
sudo cp $W/confirm7.js $C; sudo chown www-data:www-data $C
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P299-DEPLOYED
