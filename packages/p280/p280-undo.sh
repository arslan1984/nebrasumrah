#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p280-bak; V=$A/client/custom/src/views
for n in live9.js reserve7.js confirm7.js Prepare.php; do [ -f $B/$n ] || { echo "STOP: no backup. Nothing changed."; exit 1; }; done
sudo cp $B/live9.js $V/c-package/live9.js; sudo cp $B/reserve7.js $V/c-package-booking/reserve7.js; sudo cp $B/confirm7.js $V/c-package-booking/confirm7.js; sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo chown www-data:www-data $V/c-package/live9.js $V/c-package-booking/reserve7.js $V/c-package-booking/confirm7.js $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P280-UNDONE
