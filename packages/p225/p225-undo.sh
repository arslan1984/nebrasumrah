#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p225-bak
V=$A/client/custom/src/views/c-package-booking
[ -f $B/Controller.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp $B/dept1.js $V/dept1.js; sudo cp $B/queue1.js $V/queue1.js
sudo chown www-data:www-data $A/custom/Espo/Custom/Controllers/CPackageBooking.php $V/dept1.js $V/queue1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P225-UNDONE
