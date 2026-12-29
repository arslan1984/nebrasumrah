#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p365; B=$HOME/p365-bak; W=$B/w; F=$A/client/custom/src/hk-popview.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKPS365" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/hk-popview.js
python3 $S/p365-patch.py $W/hk-popview.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-popview.js ] || sudo cp -p $F $B/hk-popview.js
sudo cp $W/hk-popview.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P365-DEPLOYED
