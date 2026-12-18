#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p154-bak
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
V=$A/client/custom/src/views/c-package-booking
MD=$A/custom/Espo/Modules/HotelKurki/Resources
sudo cp -p $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo cp -p $B/CPackageBooking.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp -p $B/c-package-booking2.js $A/client/custom/src/controllers/c-package-booking2.js
sudo cp -p $B/receipt6.js $V/receipt6.js
[ -f $B/list.json ] && sudo cp -p $B/list.json $A/custom/Espo/Custom/Resources/layouts/CPackageBooking/list.json
sudo rm -f $V/reserve7.js $V/confirm7.js $MD/metadata/entityDefs/CPackageBooking.json $MD/i18n/en_US/CPackageBooking.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P154-UNDONE
