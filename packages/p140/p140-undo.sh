#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p140-bak
[ -f $B/book6.js ] || { echo "Nothing to undo."; exit 1; }
sudo cp $B/book6.js $A/client/custom/src/views/c-package-booking/book6.js; sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo chown www-data:www-data $A/client/custom/src/views/c-package-booking/book6.js $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P140-UNDONE
