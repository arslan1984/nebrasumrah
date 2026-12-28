#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p302-bak; CS=$A/client/custom/src
[ -f $B/ctl.js ] && [ -f $B/hk-badge.js ] || { echo "STOP: no backup. Nothing changed."; exit 1; }
sudo cp $B/ctl.js $CS/controllers/c-package-booking2.js; sudo cp $B/hk-badge.js $CS/hk-badge.js; sudo rm -f $CS/views/c-package-booking/hklist1.js
sudo chown www-data:www-data $CS/controllers/c-package-booking2.js $CS/hk-badge.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P302-UNDONE
