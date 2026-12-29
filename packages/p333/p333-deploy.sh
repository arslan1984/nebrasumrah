#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p333; B=$HOME/p333-bak; W=$B/w
R=$A/client/custom/src/views/c-package-booking/reserve7.js
sudo test -f $R || { echo "STOP: $R not found. Nothing changed."; exit 1; }
sudo grep -q "HKHO332" $R || { echo "STOP: p332 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO333" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $R > $W/reserve7.js
python3 $S/p333-patch.py $W/reserve7.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/reserve7.js ] || sudo cp -p $R $B/reserve7.js
sudo cp $W/reserve7.js $R; sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P333-DEPLOYED
