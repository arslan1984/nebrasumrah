#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p264; B=$HOME/p264-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/dept1.js
mkdir -p $W
sudo grep -q "HKSAV264" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $F > $W/dept1.js
python3 $S/p264-patch.py $W/dept1.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/dept1.js ] || sudo cp -p $F $B/dept1.js
sudo cp $W/dept1.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P264-DEPLOYED
