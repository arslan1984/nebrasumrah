#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p388-bak
H=$A/custom/Espo/Custom/Hooks/CPackageBooking; V=$A/client/custom/src/views
[ -f $B/Prepare.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/Prepare.php $H/Prepare.php; sudo cp $B/GroupBatch.php $H/GroupBatch.php
sudo cp $B/reserve7.js $V/c-package-booking/reserve7.js; sudo cp $B/live9.js $V/c-package/live9.js
sudo chown www-data:www-data $H/Prepare.php $H/GroupBatch.php $V/c-package-booking/reserve7.js $V/c-package/live9.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
cd $A && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P388-UNDONE
