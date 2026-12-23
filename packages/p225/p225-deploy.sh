#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p225; B=$HOME/p225-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
DJ=$V/dept1.js; QJ=$V/queue1.js
sudo grep -q "HKTRANS224" $CT || { echo "STOP: p224 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKAMEND225" $CT && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $CT > $W/C.php; sudo cat $DJ > $W/D.js; sudo cat $QJ > $W/Q.js
python3 $S/p225-patch.py php $W/C.php $S/amend.php.txt || { echo "STOP: patch failed. Nothing changed."; exit 1; }
python3 $S/p225-patch.py dept $W/D.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
python3 $S/p225-patch.py queue $W/Q.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
php -l $W/C.php >/dev/null || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/dept1.js ] || sudo cp -p $DJ $B/dept1.js
[ -f $B/queue1.js ] || sudo cp -p $QJ $B/queue1.js
sudo cp $W/C.php $CT; sudo cp $W/D.js $DJ; sudo cp $W/Q.js $QJ
sudo chown www-data:www-data $CT $DJ $QJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P225-DEPLOYED
