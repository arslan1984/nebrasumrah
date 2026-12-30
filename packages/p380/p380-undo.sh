#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p380-bak; C=$A/client/custom/src
[ -f $B/hklist1.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hklist1.js $C/views/c-package-booking/hklist1.js; sudo cp $B/confirm7.js $C/views/c-package-booking/confirm7.js; sudo cp $B/tba1.js $C/views/c-package-booking/tba1.js; sudo cp $B/hk-grlock.js $C/hk-grlock.js; sudo cp $B/reserve7.js $C/views/c-package-booking/reserve7.js
sudo chown www-data:www-data $C/views/c-package-booking/hklist1.js $C/views/c-package-booking/confirm7.js $C/views/c-package-booking/tba1.js $C/hk-grlock.js $C/views/c-package-booking/reserve7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P380-UNDONE
