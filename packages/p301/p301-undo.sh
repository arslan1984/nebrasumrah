#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p301-bak; V=$A/client/custom/src/views
for n in live9.js confirm7.js tba1.js; do [ -f $B/$n ] || { echo "STOP: no backup. Nothing changed."; exit 1; }; done
sudo cp $B/live9.js $V/c-package/live9.js; sudo cp $B/confirm7.js $V/c-package-booking/confirm7.js; sudo cp $B/tba1.js $V/c-package-booking/tba1.js
sudo chown www-data:www-data $V/c-package/live9.js $V/c-package-booking/confirm7.js $V/c-package-booking/tba1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P301-UNDONE
