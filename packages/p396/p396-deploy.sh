#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p396; B=$HOME/p396-bak; W=$B/w; F=$A/client/custom/src/views/c-package/live9.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKGC393" $F || { echo "STOP: p393 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKGD396" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/live9.js
python3 $S/p396-patch.py $W/live9.js || { echo "STOP: patch failed (the file differs from what was expected). Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $F $B/live9.js
sudo cp $W/live9.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P396-DEPLOYED
