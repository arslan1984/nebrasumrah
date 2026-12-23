#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p219; B=$HOME/p219-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo grep -q "HKDEPT213" $CT || { echo "STOP: the department queue (p214) is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKOFFICE219" $CT && { echo "STOP: the office filter is already installed. Nothing changed."; exit 1; }
[ "$(sudo sha256sum $V/queue1.js | cut -d' ' -f1)" = "866aae636db51b226b8b49d5eee76508fdcf6c93ce010fb85a99b9244a46f7c6" ] || { echo "STOP: queue1.js on the server is not the p214 version. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $CT > $W/C.php
python3 $S/p219-php.py $W/C.php $S/office.php.txt
php -l $W/C.php >/dev/null 2>&1 || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/queue1.js ] || sudo cp -p $V/queue1.js $B/queue1.js
[ -f $B/rights1.js ] || sudo cp -p $V/rights1.js $B/rights1.js
sudo cp $W/C.php $CT; sudo cp $S/queue1.js $V/queue1.js; sudo cp $S/rights1.js $V/rights1.js
sudo chown www-data:www-data $CT $V/queue1.js $V/rights1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P219-DEPLOYED
