#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p145-bak
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/book6.js $A/client/custom/src/views/c-package-booking/book6.js
sudo cp -p $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo cp -p $B/AutoVoucher.php $A/custom/Espo/Custom/Hooks/CPackageBooking/AutoVoucher.php
sudo cp -p $B/CPackageBooking.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo rm -f $A/custom/Espo/Custom/Classes/HotelKurki/Umrah/OwnQuote.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P145-UNDONE
