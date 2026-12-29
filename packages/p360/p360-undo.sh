#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p360-bak; C=$A/client/custom/src; V=$C/views/c-package-booking
[ -f $B/hklist1.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hklist1.js $V/hklist1.js; sudo cp $B/hk-grlock.js $C/hk-grlock.js; sudo cp $B/hk-popview.js $C/hk-popview.js; sudo cp $B/confirm7.js $V/confirm7.js
sudo rm -f $A/custom/Espo/Custom/Hooks/CPackageBooking/GroupBatchCancel.php
sudo chown www-data:www-data $V/hklist1.js $C/hk-grlock.js $C/hk-popview.js $V/confirm7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P360-UNDONE
