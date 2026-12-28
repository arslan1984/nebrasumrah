#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p316-bak; V=$A/client/custom/src/views
for n in live9.js reserve7.js confirm7.js receipt6.js; do [ -f $B/$n ] || { echo "STOP: no backup of $n. Nothing changed."; exit 1; }; done
sudo cp $B/live9.js $V/c-package/live9.js; sudo cp $B/reserve7.js $V/c-package-booking/reserve7.js
sudo cp $B/confirm7.js $V/c-package-booking/confirm7.js; sudo cp $B/receipt6.js $V/c-package-booking/receipt6.js
sudo chown www-data:www-data $V/c-package/live9.js $V/c-package-booking/reserve7.js $V/c-package-booking/confirm7.js $V/c-package-booking/receipt6.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P316-UNDONE
