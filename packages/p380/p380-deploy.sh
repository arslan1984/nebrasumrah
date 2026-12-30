#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p380; B=$HOME/p380-bak; W=$B/w; C=$A/client/custom/src
F1=$C/views/c-package-booking/hklist1.js; F2=$C/views/c-package-booking/confirm7.js; F3=$C/views/c-package-booking/tba1.js; F4=$C/hk-grlock.js; F5=$C/views/c-package-booking/reserve7.js
for f in $F1 $F2 $F3 $F4 $F5; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKPT379" $F1 || { echo "STOP: p379 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKPH380" $F1 && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/hklist1.js; sudo cat $F2 > $W/confirm7.js; sudo cat $F3 > $W/tba1.js; sudo cat $F4 > $W/hk-grlock.js; sudo cat $F5 > $W/reserve7.js
for n in hklist1 confirm7 tba1 hk-grlock reserve7; do python3 $S/p380-patch.py $W/$n.js || { echo "STOP: patch failed on $n. Nothing changed."; exit 1; }; done
[ -f $B/hklist1.js ] || { sudo cp -p $F1 $B/hklist1.js; sudo cp -p $F2 $B/confirm7.js; sudo cp -p $F3 $B/tba1.js; sudo cp -p $F4 $B/hk-grlock.js; sudo cp -p $F5 $B/reserve7.js; }
sudo cp $W/hklist1.js $F1; sudo cp $W/confirm7.js $F2; sudo cp $W/tba1.js $F3; sudo cp $W/hk-grlock.js $F4; sudo cp $W/reserve7.js $F5
sudo chown www-data:www-data $F1 $F2 $F3 $F4 $F5
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P380-DEPLOYED
