#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p338; B=$HOME/p338-bak; W=$B/w; M=$A/client/custom/src/hk-grlock.js
sudo test -f $M || { echo "STOP: $M not found. Nothing changed."; exit 1; }
sudo grep -q "HKHO337" $M || { echo "STOP: p337 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO338" $M && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $M > $W/hk-grlock.js
python3 $S/p338-patch.py $W/hk-grlock.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-grlock.js ] || sudo cp -p $M $B/hk-grlock.js
sudo cp $W/hk-grlock.js $M; sudo chown www-data:www-data $M
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P338-DEPLOYED
