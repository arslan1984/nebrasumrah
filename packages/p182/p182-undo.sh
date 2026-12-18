#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p182-bak; V=$A/client/custom/src/views
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/live9.js $V/c-package/live9.js
sudo cp -p $B/reserve7.js $V/c-package-booking/reserve7.js
sudo cp -p $B/receipt6.js $V/c-package-booking/receipt6.js
sudo cp -p $B/detail4.js $V/c-package-booking/detail4.js
sudo cp -p $B/c-package-booking2.js $A/client/custom/src/controllers/c-package-booking2.js
sudo cp -p $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp -p $B/entityDefs-CPackageBooking.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo cp -p $B/clientDefs-CPackageBooking.json $A/custom/Espo/Custom/Resources/metadata/clientDefs/CPackageBooking.json
if [ -f $B/list-record1.js ]; then sudo cp -p $B/list-record1.js $V/c-package-booking/list-record1.js; else sudo rm -f $V/c-package-booking/list-record1.js; fi
sudo rm -f $V/c-package-booking/review1.js $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/User.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P182-UNDONE
