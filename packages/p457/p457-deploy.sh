#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p457; B=$HOME/p457-bak; W=$B/w; D=$A/client/custom/src/views/c-package-booking
mkdir -p $W
for N in confirm7 book6; do
  sudo test -f $D/$N.js || { echo "STOP: $N.js not found. Nothing changed."; exit 1; }
  sudo grep -q "HKPZ457" $D/$N.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
  sudo cat $D/$N.js > $W/$N
  python3 $S/p457-patch.py $W/$N || { echo "STOP: patch failed for $N (the file differs from what was expected). Nothing changed."; exit 1; }
done
for N in confirm7 book6; do
  [ -f $B/$N.bak ] || sudo cp -p $D/$N.js $B/$N.bak
  sudo cp $W/$N $D/$N.js; sudo chown www-data:www-data $D/$N.js
done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P457-DEPLOYED
