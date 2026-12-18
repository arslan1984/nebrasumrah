#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p190-bak
V=$A/client/custom/src/views/c-package-booking
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp -p $B/review1.js $V/review1.js
sudo cp -p $B/RoomService.php $A/custom/Espo/Custom/Classes/HotelKurki/RoomService.php
sudo cp -p $B/CPackageBooking.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo rm -f $A/custom/Espo/Custom/Classes/HotelKurki/UbHold.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Hold.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P190-UNDONE
