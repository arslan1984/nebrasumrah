#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p238-bak
V=$A/client/custom/src/views/c-package-booking; H=$A/custom/Espo/Custom/Hooks/CPackageBooking
[ -f $B/reserve7.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
for f in reserve7.js confirm7.js; do sudo cp $B/$f $V/$f; sudo chown www-data:www-data $V/$f; done
for f in Prepare.php AutoVoucher.php; do sudo cp $B/$f $H/$f; sudo chown www-data:www-data $H/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P238-UNDONE
