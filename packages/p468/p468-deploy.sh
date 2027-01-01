#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p468; B=$HOME/p468-bak; W=$B/w
F=$A/client/custom/src/views/c-package-booking/receipt6.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
test -f $S/hk-qr.js || { echo "STOP: hk-qr.js is missing from the package. Nothing changed."; exit 1; }
sudo grep -q "HKQR468" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKAP465" $F || { echo "STOP: p465 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F > $W/r6.js
python3 $S/p468-patch.py $W/r6.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/r6.bak ] || sudo cp -p $F $B/r6.bak
sudo cp $W/r6.js $F
sudo cp $S/hk-qr.js $A/client/custom/src/hk-qr.js
sudo chown www-data:www-data $F $A/client/custom/src/hk-qr.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P468-DEPLOYED
