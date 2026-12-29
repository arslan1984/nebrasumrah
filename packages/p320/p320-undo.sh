#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p320-bak; C=$A/client/custom/src
[ -f $B/hk-badge.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hk-badge.js $C/hk-badge.js; sudo cp $B/hk-ask.js $C/hk-ask.js; sudo cp $B/Prepare.php $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo chown www-data:www-data $C/hk-badge.js $C/hk-ask.js $A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P320-UNDONE
