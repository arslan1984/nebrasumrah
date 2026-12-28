#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p315-bak; V=$A/client/custom/src/views
for n in live9.js reserve7.js confirm7.js hklist1.js Prepare.php; do [ -f $B/$n ] || { echo "STOP: no backup of $n. Nothing changed."; exit 1; }; done
sudo cp $B/live9.js $V/c-package/live9.js; sudo cp $B/reserve7.js $V/c-package-booking/reserve7.js; sudo cp $B/confirm7.js $V/c-package-booking/confirm7.js; sudo cp $B/hklist1.js $V/c-package-booking/hklist1.js
sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php; sudo rm -f $A/custom/Espo/Custom/Hooks/CPackageBooking/GroupBatch.php
sudo chown www-data:www-data $V/c-package/live9.js $V/c-package-booking/reserve7.js $V/c-package-booking/confirm7.js $V/c-package-booking/hklist1.js $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P315-UNDONE
