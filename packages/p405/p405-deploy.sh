#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p405; B=$HOME/p405-bak; W=$B/w; F=$A/client/custom/src/views/c-package-booking/hklist1.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKBN404" $F || { echo "STOP: p404 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKCN405" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/hklist1.js
python3 $S/p405-patch.py $W/hklist1.js || { echo "STOP: patch failed (the file differs from what was expected). Nothing changed."; exit 1; }
[ -f $B/hklist1.js ] || sudo cp -p $F $B/hklist1.js
sudo cp $W/hklist1.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P405-DEPLOYED
