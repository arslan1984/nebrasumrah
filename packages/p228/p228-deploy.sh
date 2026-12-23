#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p228; B=$HOME/p228-bak; W=$B/w
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
DJ=$A/client/custom/src/views/c-package-booking/dept1.js
sudo grep -q "HKBUY226" $CT || { echo "STOP: p226 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKMOFA228" $CT && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $CT > $W/C.php; sudo cat $DJ > $W/D.js
python3 $S/p228-patch.py php $W/C.php || { echo "STOP: patch failed. Nothing changed."; exit 1; }
python3 $S/p228-patch.py dept $W/D.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
php -l $W/C.php >/dev/null || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/dept1.js ] || sudo cp -p $DJ $B/dept1.js
sudo cp $W/C.php $CT; sudo cp $W/D.js $DJ; sudo chown www-data:www-data $CT $DJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P228-DEPLOYED
