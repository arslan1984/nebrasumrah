#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p335-bak
RS=$A/client/custom/src/views/c-package-booking/reserve7.js; P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
[ -f $B/Prepare.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/reserve7.js $RS; sudo cp $B/Prepare.php $P; sudo chown www-data:www-data $RS $P
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P335-UNDONE
