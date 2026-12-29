#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p363; B=$HOME/p363-bak; W=$B/w; C=$A/client/custom/src
F1=$C/hk-agenthome.js; F2=$C/hk-badge.js
for f in $F1 $F2; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKNF362" $F2 || { echo "STOP: p362 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKHM363" $F1 && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F1 > $W/hk-agenthome.js; sudo cat $F2 > $W/hk-badge.js
python3 $S/p363-patch.py home $W/hk-agenthome.js && python3 $S/p363-patch.py badge $W/hk-badge.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-agenthome.js ] || { sudo cp -p $F1 $B/hk-agenthome.js; sudo cp -p $F2 $B/hk-badge.js; }
sudo cp $W/hk-agenthome.js $F1; sudo cp $W/hk-badge.js $F2; sudo chown www-data:www-data $F1 $F2
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P363-DEPLOYED
