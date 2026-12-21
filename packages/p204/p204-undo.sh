#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p204-bak
[ -f $B/Prepare.php ] || { echo "Nothing to undo."; exit 1; }
sudo cp -p $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo cp -p $B/reserve7.js $A/client/custom/src/views/c-package-booking/reserve7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P204-UNDONE
