#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p162-bak
V=$A/client/custom/src/views/c-package-booking
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/confirm7.js $B/reserve7.js $B/receipt6.js $V/
sudo cp -p $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P162-UNDONE
