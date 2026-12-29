#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p326; B=$HOME/p326-bak; W=$B/w
R=$A/client/custom/src/hk-badge.js
sudo test -f $R || { echo "STOP: $R not found. Nothing changed."; exit 1; }
sudo grep -q "HKNV325" $R || { echo "STOP: p325 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKNV326" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $R > $W/hk-badge.js
python3 $S/p326-patch.py $W/hk-badge.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-badge.js ] || sudo cp -p $R $B/hk-badge.js
sudo cp $W/hk-badge.js $R; sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P326-DEPLOYED
