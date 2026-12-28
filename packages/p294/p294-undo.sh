#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p294-bak; V=$A/client/custom/src/views/c-package-booking
for n in reserve7.js tba1.js confirm7.js Prepare.php ed.json; do [ -f $B/$n ] || { echo "STOP: no backup. Nothing changed."; exit 1; }; done
sudo cp $B/reserve7.js $V/reserve7.js; sudo cp $B/tba1.js $V/tba1.js; sudo cp $B/confirm7.js $V/confirm7.js
sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo cp $B/ed.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo chown www-data:www-data $V/reserve7.js $V/tba1.js $V/confirm7.js $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P294-UNDONE
