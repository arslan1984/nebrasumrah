#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p221; B=$HOME/p221-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
RT=$A/client/custom/src/controllers/c-package-booking2.js
LR=$V/list-record1.js
for f in $CT $RT $LR; do [ -f $f ] || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKOFFICE219" $CT || { echo "STOP: p219 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKTRACK221" $CT && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $CT > $W/C.php; sudo cat $RT > $W/R.js; sudo cat $LR > $W/L.js
python3 $S/p221-patch.py php $W/C.php $S/track.php.txt
python3 $S/p221-patch.py route $W/R.js
python3 $S/p221-patch.py list $W/L.js
php -l $W/C.php >/dev/null || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/route.js ] || sudo cp -p $RT $B/route.js
[ -f $B/list-record1.js ] || sudo cp -p $LR $B/list-record1.js
sudo cp $W/C.php $CT; sudo cp $W/R.js $RT; sudo cp $W/L.js $LR; sudo cp $S/track1.js $V/track1.js
sudo chown www-data:www-data $CT $RT $LR $V/track1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P221-DEPLOYED
