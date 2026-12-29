#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p362-bak; C=$A/client/custom/src
[ -f $B/hk-badge.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hk-badge.js $C/hk-badge.js; sudo cp $B/live9.js $C/views/c-package/live9.js; sudo cp $B/welcome.js $C/views/welcome/index.js; sudo cp $B/hklist1.js $C/views/c-package-booking/hklist1.js
sudo chown www-data:www-data $C/hk-badge.js $C/views/c-package/live9.js $C/views/welcome/index.js $C/views/c-package-booking/hklist1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P362-UNDONE
