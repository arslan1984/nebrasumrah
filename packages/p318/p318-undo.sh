#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p318-bak
V=$A/client/custom/src/views/c-package-booking
[ -f $B/confirm7.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
for n in reserve7 confirm7 receipt6 hklist1; do sudo cp $B/$n.js $V/$n.js; sudo chown www-data:www-data $V/$n.js; done
sudo rm -f $A/client/custom/src/hk-grlock.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P318-UNDONE
