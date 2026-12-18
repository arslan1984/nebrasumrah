#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p155-bak
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/CPackageBooking.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P155-UNDONE
