#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p344; B=$HOME/p344-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking; L=$V/hklist1.js; R=$V/receipt6.js; C=$V/confirm7.js
for f in $L $R $C; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKGU342" $R || { echo "STOP: p342 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKRB343" $L || { echo "STOP: p343 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO337" $C || { echo "STOP: p337 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKTH344" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/hklist1.js; sudo cat $R > $W/receipt6.js; sudo cat $C > $W/confirm7.js
python3 $S/p344-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
python3 $S/p344-patch.py receipt $W/receipt6.js || { echo "STOP: invoice patch failed. Nothing changed."; exit 1; }
python3 $S/p344-patch.py confirm $W/confirm7.js || { echo "STOP: hold page patch failed. Nothing changed."; exit 1; }
[ -f $B/hklist1.js ] || sudo cp -p $L $B/hklist1.js; [ -f $B/receipt6.js ] || sudo cp -p $R $B/receipt6.js; [ -f $B/confirm7.js ] || sudo cp -p $C $B/confirm7.js
sudo cp $W/hklist1.js $L; sudo cp $W/receipt6.js $R; sudo cp $W/confirm7.js $C; sudo chown www-data:www-data $L $R $C
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P344-DEPLOYED
