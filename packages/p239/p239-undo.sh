#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p239-bak; D=$A/client/custom/src/views
[ -f $B/live9.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/live9.js $D/c-package/live9.js; sudo cp $B/live3.js $D/c-air-group/live3.js; sudo cp $B/receipt6.js $D/c-package-booking/receipt6.js
sudo chown www-data:www-data $D/c-package/live9.js $D/c-air-group/live3.js $D/c-package-booking/receipt6.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P239-UNDONE
