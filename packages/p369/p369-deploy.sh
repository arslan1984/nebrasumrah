#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p369; B=$HOME/p369-bak; W=$B/w; F=$A/client/custom/src/views/c-package-booking/receipt6.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKUR366" $F || { echo "STOP: p366 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKCF369" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/receipt6.js
python3 $S/p369-patch.py $W/receipt6.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/receipt6.js ] || sudo cp -p $F $B/receipt6.js
sudo cp $W/receipt6.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P369-DEPLOYED
