#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p175-bak
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/live9.js $A/client/custom/src/views/c-package/live9.js
sudo cp -p $B/reserve7.js $A/client/custom/src/views/c-package-booking/reserve7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P175-UNDONE
