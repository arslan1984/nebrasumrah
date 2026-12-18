#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p141-bak; D=$A/client/custom/src
[ -f $B/book6.js ] || { echo "Nothing to undo."; exit 1; }
sudo cp $B/book6.js $D/views/c-package-booking/book6.js; sudo cp $B/hk-pax3.js $D/hk-pax3.js
sudo chown www-data:www-data $D/views/c-package-booking/book6.js $D/hk-pax3.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P141-UNDONE
