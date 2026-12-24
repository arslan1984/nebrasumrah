#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p263; B=$HOME/p263-bak; W=$B/w
P=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
J=$A/client/custom/src/views/c-package-booking/review1.js
mkdir -p $W
sudo grep -q "HKMAN263" $J && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $P > $W/CPackageBooking.php; sudo cat $J > $W/review1.js
python3 $S/p263-patch.py php $W/CPackageBooking.php || { echo "STOP: php patch failed. Nothing changed."; exit 1; }
python3 $S/p263-patch.py js $W/review1.js || { echo "STOP: js patch failed. Nothing changed."; exit 1; }
php -l $W/CPackageBooking.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
[ -f $B/CPackageBooking.php ] || sudo cp -p $P $B/CPackageBooking.php
[ -f $B/review1.js ] || sudo cp -p $J $B/review1.js
sudo cp $W/CPackageBooking.php $P; sudo cp $W/review1.js $J; sudo chown www-data:www-data $P $J
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P263-DEPLOYED
