#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p422; B=$HOME/p422-bak; W=$B/w; V=$A/client/custom/src/views/c-package-booking
KEYS="confirm7 reserve7 book6"
for k in $KEYS; do
  sudo test -f $V/$k.js || { echo "STOP: $V/$k.js not found. Nothing changed."; exit 1; }
  sudo grep -q "HKCW422" $V/$k.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W
for k in $KEYS; do sudo cat $V/$k.js > $W/$k.js; python3 $S/p422-patch.py $W/$k.js || { echo "STOP: patch failed for $k (the file differs from what was expected). Nothing changed."; exit 1; }; done
for k in $KEYS; do [ -f $B/$k.js ] || sudo cp -p $V/$k.js $B/$k.js; done
for k in $KEYS; do sudo cp $W/$k.js $V/$k.js; sudo chown www-data:www-data $V/$k.js; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P422-DEPLOYED
