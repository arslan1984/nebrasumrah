#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p415; B=$HOME/p415-bak; W=$B/w; F=$A/client/custom/src/hk-grlock.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKVH415" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/hk-grlock.js
python3 $S/p415-patch.py $W/hk-grlock.js || { echo "STOP: patch failed (the file differs from what was expected). Nothing changed."; exit 1; }
[ -f $B/hk-grlock.js ] || sudo cp -p $F $B/hk-grlock.js
sudo cp $W/hk-grlock.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P415-DEPLOYED
