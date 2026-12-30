#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p402; B=$HOME/p402-bak; W=$B/w; V=$A/client/custom/src/views/c-package-booking
F1=$V/reserve7.js; F2=$V/confirm7.js
for F in $F1 $F2; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKPA402" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W; sudo cat $F1 > $W/reserve7.js; sudo cat $F2 > $W/confirm7.js
python3 $S/p402-patch.py $W/reserve7.js && python3 $S/p402-patch.py $W/confirm7.js || { echo "STOP: patch failed (a file differs from what was expected). Nothing changed."; exit 1; }
[ -f $B/reserve7.js ] || { sudo cp -p $F1 $B/reserve7.js; sudo cp -p $F2 $B/confirm7.js; }
sudo cp $W/reserve7.js $F1; sudo cp $W/confirm7.js $F2; sudo chown www-data:www-data $F1 $F2
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P402-DEPLOYED
