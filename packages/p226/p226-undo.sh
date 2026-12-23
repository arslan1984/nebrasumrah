#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p226-bak
[ -f $B/Controller.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp $B/dept1.js $A/client/custom/src/views/c-package-booking/dept1.js
sudo cp $B/Gl.php $A/custom/Espo/Custom/Classes/HotelKurki/Accounting/Gl.php
sudo chown www-data:www-data $A/custom/Espo/Custom/Controllers/CPackageBooking.php $A/client/custom/src/views/c-package-booking/dept1.js $A/custom/Espo/Custom/Classes/HotelKurki/Accounting/Gl.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P226-UNDONE
