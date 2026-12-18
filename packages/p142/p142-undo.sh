#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p142-bak
[ -f $B/hk-pax3.js ] || { echo "Nothing to undo."; exit 1; }
sudo cp $B/hk-pax3.js $A/client/custom/src/hk-pax3.js; sudo chown www-data:www-data $A/client/custom/src/hk-pax3.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P142-UNDONE
