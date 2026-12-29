#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p364; B=$HOME/p364-bak; W=$B/w; F=$A/client/custom/src/hk-badge.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKHM363" $F || { echo "STOP: p363 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKRH364" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/hk-badge.js
python3 $S/p364-patch.py $W/hk-badge.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-badge.js ] || sudo cp -p $F $B/hk-badge.js
sudo cp $W/hk-badge.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P364-DEPLOYED
