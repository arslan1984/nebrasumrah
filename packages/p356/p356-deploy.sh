#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p356; B=$HOME/p356-bak; W=$B/w
C=$A/client/custom/src; V=$C/views/c-package-booking; M=$C/hk-grlock.js; L=$V/hklist1.js
for f in $M $L; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKSO355" $M || { echo "STOP: p355 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO353" $L || { echo "STOP: p353 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKBK356" $M && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $M > $W/hk-grlock.js; sudo cat $L > $W/hklist1.js
python3 $S/p356-patch.py lock $W/hk-grlock.js || { echo "STOP: pop-up patch failed. Nothing changed."; exit 1; }
python3 $S/p356-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-grlock.js ] || sudo cp -p $M $B/hk-grlock.js; [ -f $B/hklist1.js ] || sudo cp -p $L $B/hklist1.js
sudo cp $W/hk-grlock.js $M; sudo cp $W/hklist1.js $L; sudo chown www-data:www-data $M $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P356-DEPLOYED
