#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p191-bak
V=$A/client/custom/src/views/c-package-booking
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/receipt6.js $B/list-record1.js $B/confirm7.js $V/
sudo cp -p $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo cp -p $B/CPackageBooking.json $A/custom/Espo/Modules/HotelKurki/Resources/i18n/en_US/CPackageBooking.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P191-UNDONE
