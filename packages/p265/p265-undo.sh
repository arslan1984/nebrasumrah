#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p265-bak; D=$A/client/custom/src/views/c-package-booking
[ -f $B/reserve7.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
for f in reserve7 confirm7; do sudo cp $B/$f.js $D/$f.js; sudo chown www-data:www-data $D/$f.js; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P265-UNDONE
