#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p453-bak
[ -f $B/js.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/js.bak $A/client/custom/src/views/c-package-booking/reserve7.js
sudo cp $B/prep.bak $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo chown www-data:www-data $A/client/custom/src/views/c-package-booking/reserve7.js $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P453-UNDONE
