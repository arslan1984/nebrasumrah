#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p271; B=$HOME/p271-bak
V=$A/client/custom/src/views/c-package-booking
[ -d $B ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo cp $B/ReleaseHolds.php $A/custom/Espo/Custom/Classes/Jobs/ReleaseHolds.php
sudo cp $B/c-package-booking2.js $A/client/custom/src/controllers/c-package-booking2.js
sudo cp $B/entityDefs.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo cp $B/reserve7.js $V/reserve7.js; sudo cp $B/confirm7.js $V/confirm7.js
sudo rm -f $V/tba1.js $V/tbapick1.js $A/custom/Espo/Custom/Classes/HotelKurki/Tba.php $A/custom/Espo/Custom/Hooks/CPackageBooking/TbaDoc.php
sudo cp $S/tab.php /tmp/pkg-tab271.php; sudo chmod 644 /tmp/pkg-tab271.php; sudo -u www-data php /tmp/pkg-tab271.php $A undo
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P271-UNDONE
