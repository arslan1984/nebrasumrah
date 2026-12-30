#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p412; B=$HOME/p412-bak; W=$B/w; F=$A/client/custom/src/views/c-package-booking/confirm7.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKRL412" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/confirm7.js
python3 $S/p412-patch.py $W/confirm7.js || { echo "STOP: patch failed (the file differs from what was expected). Nothing changed."; exit 1; }
[ -f $B/confirm7.js ] || sudo cp -p $F $B/confirm7.js
sudo cp $W/confirm7.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P412-DEPLOYED
