#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p218; B=$HOME/p218-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
RC=$V/receipt6.js
for f in $CT $RC; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
mkdir -p $W
sudo cat $CT > $W/C.php; sudo cat $RC > $W/rc.js
python3 $S/p218-patch.py php $W/C.php
php -l $W/C.php >/dev/null 2>&1 || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
python3 $S/p218-patch.py js $W/rc.js
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/receipt6.js ] || sudo cp -p $RC $B/receipt6.js
sudo cp $W/C.php $CT; sudo cp $W/rc.js $RC
sudo chown www-data:www-data $CT $RC
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P218-DEPLOYED
