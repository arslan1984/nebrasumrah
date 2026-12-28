#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p292-bak; V=$A/client/custom/src/views
for n in live9.js reserve7.js confirm7.js tba1.js Prepare.php Ctrl.php ed.json; do [ -f $B/$n ] || { echo "STOP: no backup. Nothing changed."; exit 1; }; done
sudo cp $B/live9.js $V/c-package/live9.js
sudo cp $B/reserve7.js $V/c-package-booking/reserve7.js; sudo cp $B/confirm7.js $V/c-package-booking/confirm7.js; sudo cp $B/tba1.js $V/c-package-booking/tba1.js
sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo cp $B/Ctrl.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp $B/ed.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo chown -R www-data:www-data $V/c-package $V/c-package-booking $A/custom/Espo/Custom/Hooks/CPackageBooking $A/custom/Espo/Custom/Controllers/CPackageBooking.php $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P292-UNDONE
