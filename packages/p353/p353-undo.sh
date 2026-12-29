#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p353-bak; C=$A/client/custom/src; V=$C/views/c-package-booking
[ -f $B/hk-grlock.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hk-grlock.js $C/hk-grlock.js; sudo cp $B/hklist1.js $V/hklist1.js; sudo cp $B/reserve7.js $V/reserve7.js
sudo chown www-data:www-data $C/hk-grlock.js $V/hklist1.js $V/reserve7.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P353-UNDONE
