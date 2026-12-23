#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p221-bak; V=$A/client/custom/src/views/c-package-booking
[ -f $B/Controller.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp $B/route.js $A/client/custom/src/controllers/c-package-booking2.js
sudo cp $B/list-record1.js $V/list-record1.js
sudo rm -f $V/track1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P221-UNDONE
