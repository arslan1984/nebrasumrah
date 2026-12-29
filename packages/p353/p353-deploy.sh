#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p353; B=$HOME/p353-bak; W=$B/w
C=$A/client/custom/src; V=$C/views/c-package-booking; M=$C/hk-grlock.js; L=$V/hklist1.js; RS=$V/reserve7.js
for f in $M $L $RS; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKHO350" $M || { echo "STOP: p350 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKPV352" $L || { echo "STOP: p352 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO337" $RS || { echo "STOP: p337 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO353" $M && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $M > $W/hk-grlock.js; sudo cat $L > $W/hklist1.js; sudo cat $RS > $W/reserve7.js
python3 $S/p353-patch.py lock $W/hk-grlock.js || { echo "STOP: pop-up patch failed. Nothing changed."; exit 1; }
python3 $S/p353-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
python3 $S/p353-patch.py reserve $W/reserve7.js || { echo "STOP: booking screen patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-grlock.js ] || sudo cp -p $M $B/hk-grlock.js; [ -f $B/hklist1.js ] || sudo cp -p $L $B/hklist1.js; [ -f $B/reserve7.js ] || sudo cp -p $RS $B/reserve7.js
sudo cp $W/hk-grlock.js $M; sudo cp $W/hklist1.js $L; sudo cp $W/reserve7.js $RS; sudo chown www-data:www-data $M $L $RS
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P353-DEPLOYED
