#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p259; B=$HOME/p259-bak; W=$B/w
F=$A/client/custom/src/views/welcome/index.js
mkdir -p $W
sudo grep -q "HKWLC259" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $F > $W/index.js
python3 $S/p259-patch.py $W/index.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/index.js ] || sudo cp -p $F $B/index.js
sudo cp $W/index.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P259-DEPLOYED
