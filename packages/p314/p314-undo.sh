#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p314-bak
[ -f $B/hk-badge.js ] && [ -f $B/hklist1.js ] || { echo "STOP: no backup. Nothing changed."; exit 1; }
sudo cp $B/hk-badge.js $A/client/custom/src/hk-badge.js; sudo cp $B/hklist1.js $A/client/custom/src/views/c-package-booking/hklist1.js
sudo chown www-data:www-data $A/client/custom/src/hk-badge.js $A/client/custom/src/views/c-package-booking/hklist1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P314-UNDONE
