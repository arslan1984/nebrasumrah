#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p472-bak
for N in af r6; do [ -f $B/$N.bak ] || { echo "STOP: no backup ($N). Nothing changed."; exit 1; }; done
sudo cp $B/af.bak $A/client/custom/src/hk-agentfix.js
sudo cp $B/r6.bak $A/client/custom/src/views/c-package-booking/receipt6.js
sudo chown www-data:www-data $A/client/custom/src/hk-agentfix.js $A/client/custom/src/views/c-package-booking/receipt6.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P472-UNDONE
