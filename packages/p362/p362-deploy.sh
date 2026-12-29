#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p362; B=$HOME/p362-bak; W=$B/w; C=$A/client/custom/src
F1=$C/hk-badge.js; F2=$C/views/c-package/live9.js; F3=$C/views/welcome/index.js; F4=$C/views/c-package-booking/hklist1.js
for f in $F1 $F2 $F3 $F4; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKNV326" $F1 || { echo "STOP: menu package p326 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKCS359" $F4 || { echo "STOP: p359 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKNF362" $F1 && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/hk-badge.js; sudo cat $F2 > $W/live9.js; sudo cat $F3 > $W/welcome.js; sudo cat $F4 > $W/hklist1.js
python3 $S/p362-patch.py badge $W/hk-badge.js && python3 $S/p362-patch.py live $W/live9.js && python3 $S/p362-patch.py welcome $W/welcome.js && python3 $S/p362-patch.py list $W/hklist1.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-badge.js ] || { sudo cp -p $F1 $B/hk-badge.js; sudo cp -p $F2 $B/live9.js; sudo cp -p $F3 $B/welcome.js; sudo cp -p $F4 $B/hklist1.js; }
sudo cp $W/hk-badge.js $F1; sudo cp $W/live9.js $F2; sudo cp $W/welcome.js $F3; sudo cp $W/hklist1.js $F4
sudo chown www-data:www-data $F1 $F2 $F3 $F4
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P362-DEPLOYED
