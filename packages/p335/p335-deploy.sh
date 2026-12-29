#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p335; B=$HOME/p335-bak; W=$B/w
RS=$A/client/custom/src/views/c-package-booking/reserve7.js; P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
for f in $RS $P; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKHO324" $RS || { echo "STOP: p324 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO324" $P || { echo "STOP: p324 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO335" $P && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $RS > $W/reserve7.js; sudo cat $P > $W/Prepare.php
python3 $S/p335-patch.py reserve $W/reserve7.js || { echo "STOP: passenger screen patch failed. Nothing changed."; exit 1; }
python3 $S/p335-patch.py prep $W/Prepare.php || { echo "STOP: server patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
[ -f $B/reserve7.js ] || sudo cp -p $RS $B/reserve7.js; [ -f $B/Prepare.php ] || sudo cp -p $P $B/Prepare.php
sudo cp $W/reserve7.js $RS; sudo cp $W/Prepare.php $P; sudo chown www-data:www-data $RS $P
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P335-DEPLOYED
