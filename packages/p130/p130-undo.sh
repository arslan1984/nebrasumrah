#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p130-bak; V=$A/client/custom/src/views
[ -f $B/book6.js ] || { echo "Nothing to undo."; exit 1; }
sudo cp $B/book6.js $V/c-package-booking/book6.js; sudo cp $B/live9.js $V/c-package/live9.js; sudo cp $B/hk-agenthome.js $A/client/custom/src/hk-agenthome.js
sudo chown www-data:www-data $V/c-package-booking/book6.js $V/c-package/live9.js $A/client/custom/src/hk-agenthome.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P130-UNDONE
