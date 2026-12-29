#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p355; B=$HOME/p355-bak; W=$B/w; L=$A/client/custom/src/hk-grlock.js
sudo test -f $L || { echo "STOP: $L not found. Nothing changed."; exit 1; }
sudo grep -q "HKHO353" $L || { echo "STOP: p353 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKSO355" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/hk-grlock.js
python3 $S/p355-patch.py $W/hk-grlock.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-grlock.js ] || sudo cp -p $L $B/hk-grlock.js
sudo cp $W/hk-grlock.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P355-DEPLOYED
