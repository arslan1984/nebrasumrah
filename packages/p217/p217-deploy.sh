#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p217; B=$HOME/p217-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo grep -q "HKDEPT213" $CT || { echo "STOP: the department queue (p214) is not installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $CT > $W/C.php
python3 $S/p217-php.py $W/C.php
php -l $W/C.php >/dev/null 2>&1 || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/dept1.js ] || sudo cp -p $V/dept1.js $B/dept1.js
sudo cp $W/C.php $CT; sudo cp $S/dept1.js $V/dept1.js
sudo chown www-data:www-data $CT $V/dept1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P217-DEPLOYED
