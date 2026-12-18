#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p131-bak; D=$A/client/custom/src
[ -f $B/hk-pax3.js ] || { echo "Nothing to undo."; exit 1; }
sudo cp $B/hk-agenthome.js $D/hk-agenthome.js; sudo cp $B/hk-pax3.js $D/hk-pax3.js
sudo chown www-data:www-data $D/hk-agenthome.js $D/hk-pax3.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P131-UNDONE
