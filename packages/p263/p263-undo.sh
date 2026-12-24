#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p263-bak
[ -f $B/review1.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/CPackageBooking.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp $B/review1.js $A/client/custom/src/views/c-package-booking/review1.js
sudo chown www-data:www-data $A/custom/Espo/Custom/Controllers/CPackageBooking.php $A/client/custom/src/views/c-package-booking/review1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P263-UNDONE
