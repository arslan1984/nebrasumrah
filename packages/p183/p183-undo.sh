#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p183-bak
V=$A/client/custom/src/views/c-package-booking
H=$A/custom/Espo/Custom/Hooks/CPackageBooking
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/confirm7.js $V/confirm7.js
sudo cp -p $B/review1.js $V/review1.js
sudo cp -p $B/list-record1.js $V/list-record1.js
sudo cp -p $B/Prepare.php $H/Prepare.php
sudo cp -p $B/Portal.php $H/Portal.php
sudo cp -p $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P183-UNDONE
