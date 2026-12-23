#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p229; B=$HOME/p229-bak; W=$B/w
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo grep -q "HKMOFA228" $CT || { echo "STOP: p228 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKMOFA229" $CT && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $CT > $W/C.php
python3 $S/p229-patch.py $W/C.php || { echo "STOP: patch failed. Nothing changed."; exit 1; }
php -l $W/C.php >/dev/null || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
sudo cp $W/C.php $CT; sudo chown www-data:www-data $CT
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P229-DEPLOYED
