#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p181-bak; V=$A/client/custom/src/views
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/live9.js $V/c-package/live9.js
sudo cp -p $B/reserve7.js $V/c-package-booking/reserve7.js
sudo cp -p $B/receipt6.js $V/c-package-booking/receipt6.js
sudo cp -p $B/clientDefs-CPackageBooking.json $A/custom/Espo/Custom/Resources/metadata/clientDefs/CPackageBooking.json
sudo rm -f $V/c-package-booking/list-record1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P181-UNDONE
