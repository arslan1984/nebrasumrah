#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p344-bak; V=$A/client/custom/src/views/c-package-booking
[ -f $B/receipt6.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hklist1.js $V/hklist1.js; sudo cp $B/receipt6.js $V/receipt6.js; sudo cp $B/confirm7.js $V/confirm7.js
sudo chown www-data:www-data $V/hklist1.js $V/receipt6.js $V/confirm7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P344-UNDONE
