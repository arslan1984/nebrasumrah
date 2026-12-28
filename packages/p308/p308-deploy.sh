#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p308; B=$HOME/p308-bak; W=$B/w
HB=$A/client/custom/src/hk-badge.js
sudo test -f $HB || { echo "STOP: $HB not found. Nothing changed."; exit 1; }
sudo grep -q "HKTBA272" $HB || { echo "STOP: the TBA menu code is missing. Nothing changed."; exit 1; }
sudo grep -q "HKGB308" $HB && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $HB > $W/hk-badge.js
python3 $S/p308-patch.py $W/hk-badge.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-badge.js ] || sudo cp -p $HB $B/hk-badge.js
sudo cp $W/hk-badge.js $HB; sudo chown www-data:www-data $HB
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P308-DEPLOYED
