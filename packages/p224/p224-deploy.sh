#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p224; B=$HOME/p224-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
DJ=$V/dept1.js
sudo grep -q "HKTRACK221" $CT || { echo "STOP: p221 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKTRANS224" $CT && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $CT > $W/C.php; sudo cat $DJ > $W/D.js
python3 $S/p224-patch.py php $W/C.php $S/helpers.php.txt $S/act.php.txt
python3 $S/p224-patch.py js $W/D.js $S/panel.js.txt
php -l $W/C.php >/dev/null || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/dept1.js ] || sudo cp -p $DJ $B/dept1.js
sudo cp $W/C.php $CT; sudo cp $W/D.js $DJ
sudo chown www-data:www-data $CT $DJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P224-DEPLOYED
