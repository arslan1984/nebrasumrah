#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p352; B=$HOME/p352-bak; W=$B/w
C=$A/client/custom/src; V=$C/views/c-package-booking; L=$V/hklist1.js; R=$V/receipt6.js; P=$C/hk-popview.js
for f in $L $R; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKIC348" $L || { echo "STOP: p348 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKNC351" $R || { echo "STOP: p351 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKPV352" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/hklist1.js; sudo cat $R > $W/receipt6.js
python3 $S/p352-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
python3 $S/p352-patch.py receipt $W/receipt6.js || { echo "STOP: invoice patch failed. Nothing changed."; exit 1; }
[ -f $B/hklist1.js ] || sudo cp -p $L $B/hklist1.js; [ -f $B/receipt6.js ] || sudo cp -p $R $B/receipt6.js
sudo cp $S/hk-popview.js $P; sudo cp $W/hklist1.js $L; sudo cp $W/receipt6.js $R; sudo chown www-data:www-data $P $L $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P352-DEPLOYED
