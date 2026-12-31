#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p422-bak; V=$A/client/custom/src/views/c-package-booking
[ -f $B/confirm7.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
for k in confirm7 reserve7 book6; do sudo cp $B/$k.js $V/$k.js; sudo chown www-data:www-data $V/$k.js; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P422-UNDONE
