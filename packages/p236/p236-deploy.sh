#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p236; B=$HOME/p236-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
mkdir -p $W
for f in book6 reserve7 confirm7; do
  sudo grep -q "HKRV236" $V/$f.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
  sudo cat $V/$f.js > $W/$f.js
  if [ $f = reserve7 ]; then python3 $S/p236-patch.py $W/$f.js || { echo "STOP: patch failed on $f. Nothing changed."; exit 1; }
  else python3 $S/p236-dates.py $W/$f.js || { echo "STOP: patch failed on $f. Nothing changed."; exit 1; }; fi
done
for f in book6 reserve7 confirm7; do [ -f $B/$f.js ] || sudo cp -p $V/$f.js $B/$f.js; done
for f in book6 reserve7 confirm7; do sudo cp $W/$f.js $V/$f.js; sudo chown www-data:www-data $V/$f.js; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P236-DEPLOYED
