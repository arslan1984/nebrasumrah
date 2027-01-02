#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p499; B=$HOME/p499-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/hklist1.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKAP499" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKDR496" $F || { echo "STOP: p496 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F > $W/hl.js
python3 $S/p499-patch.py $W/hl.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hl.bak ] || sudo cp -p $F $B/hl.bak
sudo cp $W/hl.js $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P499-DEPLOYED
