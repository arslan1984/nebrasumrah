#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p275-bak; V=$A/client/custom/src/views
[ -f $B/live9.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/live9.js $V/c-package/live9.js; sudo cp $B/reserve7.js $V/c-package-booking/reserve7.js; sudo cp $B/confirm7.js $V/c-package-booking/confirm7.js
sudo cp $B/TbaDoc.php $A/custom/Espo/Custom/Hooks/CPackageBooking/TbaDoc.php
sudo cp $B/entityDefs.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo rm -f $A/client/custom/lib/html2canvas.min.js $A/client/custom/lib/jspdf.umd.min.js
sudo chown www-data:www-data $V/c-package/live9.js $V/c-package-booking/reserve7.js $V/c-package-booking/confirm7.js $A/custom/Espo/Custom/Hooks/CPackageBooking/TbaDoc.php $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P275-UNDONE
