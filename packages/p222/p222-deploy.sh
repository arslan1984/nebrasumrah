#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p222; B=$HOME/p222-bak; W=$B/w
LR=$A/client/custom/src/views/c-package-booking/list-record1.js
sudo grep -q "HKTRACK221" $LR || { echo "STOP: p221 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKPHONE222" $LR && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $LR > $W/L.js
python3 $S/p222-patch.py $W/L.js
[ -f $B/list-record1.js ] || sudo cp -p $LR $B/list-record1.js
sudo cp $W/L.js $LR; sudo chown www-data:www-data $LR
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
echo P222-DEPLOYED
