#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p192-bak
V=$A/client/custom/src/views/c-package-booking; VP=$A/client/custom/src/views/c-package
C=$A/custom/Espo/Custom
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/SeatSync.php $C/Classes/HotelKurki/
sudo cp -p $B/ReleaseHolds.php $C/Classes/Jobs/
sudo cp -p $B/AgentPortal.php $B/CPackageBooking.php $C/Controllers/
sudo cp -p $B/Prepare.php $C/Hooks/CPackageBooking/
sudo cp -p $B/reserve7.js $B/confirm7.js $B/receipt6.js $V/
sudo cp -p $B/live9.js $VP/
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P192-UNDONE
