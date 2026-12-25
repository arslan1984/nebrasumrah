#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p270; B=$HOME/p270-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/reserve7.js
mkdir -p $W
sudo grep -q "HKKRT270" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $F > $W/reserve7.js
python3 $S/p270-patch.py $W/reserve7.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/reserve7.js ] || sudo cp -p $F $B/reserve7.js
sudo cp $W/reserve7.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P270-DEPLOYED
