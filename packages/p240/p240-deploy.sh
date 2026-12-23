#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p240; B=$HOME/p240-bak; W=$B/w
F=$A/client/custom/src/views/c-package/live9.js
sudo grep -q "HKCITY240" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/l.js
python3 $S/p240-patch.py $W/l.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $F $B/live9.js
sudo cp $W/l.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P240-DEPLOYED
