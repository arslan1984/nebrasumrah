#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p267-bak; D=$A/client/custom/src/views/c-package-booking
[ -f $B/reserve7.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/reserve7.js $D/reserve7.js; sudo cp $B/confirm7.js $D/confirm7.js
sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo chown www-data:www-data $D/reserve7.js $D/confirm7.js $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P267-UNDONE
