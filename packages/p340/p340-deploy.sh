#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p340; B=$HOME/p340-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking; L=$V/hklist1.js; R=$V/receipt6.js
for f in $L $R; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKVU339" $R || { echo "STOP: p339 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKUN340" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/hklist1.js; sudo cat $R > $W/receipt6.js
python3 $S/p340-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
python3 $S/p340-patch.py receipt $W/receipt6.js || { echo "STOP: receipt patch failed. Nothing changed."; exit 1; }
[ -f $B/hklist1.js ] || sudo cp -p $L $B/hklist1.js; [ -f $B/receipt6.js ] || sudo cp -p $R $B/receipt6.js
sudo cp $W/hklist1.js $L; sudo cp $W/receipt6.js $R; sudo chown www-data:www-data $L $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P340-DEPLOYED
