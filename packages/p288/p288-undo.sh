#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p288-bak
[ -f $B/live9.js ] && [ -f $B/reserve7.js ] || { echo "STOP: no backup. Nothing changed."; exit 1; }
sudo cp $B/live9.js $A/client/custom/src/views/c-package/live9.js; sudo chown www-data:www-data $A/client/custom/src/views/c-package/live9.js
sudo cp $B/reserve7.js $A/client/custom/src/views/c-package-booking/reserve7.js; sudo chown www-data:www-data $A/client/custom/src/views/c-package-booking/reserve7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P288-UNDONE
