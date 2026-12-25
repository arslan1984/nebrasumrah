#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p267; B=$HOME/p267-bak; W=$B/w
D=$A/client/custom/src/views/c-package-booking
P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
mkdir -p $W
sudo grep -q "HKKID267" $D/reserve7.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $D/reserve7.js > $W/reserve7.js; sudo cat $D/confirm7.js > $W/confirm7.js; sudo cat $P > $W/Prepare.php
python3 $S/p267-patch.py reserve $W/reserve7.js || { echo "STOP: reserve7 patch failed. Nothing changed."; exit 1; }
python3 $S/p267-patch.py confirm $W/confirm7.js || { echo "STOP: confirm7 patch failed. Nothing changed."; exit 1; }
python3 $S/p267-patch.py php $W/Prepare.php || { echo "STOP: Prepare patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
for f in reserve7.js confirm7.js; do [ -f $B/$f ] || sudo cp -p $D/$f $B/$f; done
[ -f $B/Prepare.php ] || sudo cp -p $P $B/Prepare.php
sudo cp $W/reserve7.js $D/reserve7.js; sudo cp $W/confirm7.js $D/confirm7.js; sudo cp $W/Prepare.php $P
sudo chown www-data:www-data $D/reserve7.js $D/confirm7.js $P
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P267-DEPLOYED
