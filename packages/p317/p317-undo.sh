#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p317-bak; V=$A/client/custom/src/views/c-package-booking
for n in reserve7.js confirm7.js; do [ -f $B/$n ] || { echo "STOP: no backup of $n. Nothing changed."; exit 1; }; done
sudo cp $B/reserve7.js $V/reserve7.js; sudo cp $B/confirm7.js $V/confirm7.js; sudo chown www-data:www-data $V/reserve7.js $V/confirm7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P317-UNDONE
