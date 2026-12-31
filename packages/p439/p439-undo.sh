#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p439-bak; D=$A/client/custom/src/views/c-package-booking
[ -f $B/receipt.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/receipt.bak $D/receipt6.js; sudo cp $B/list.bak $D/hklist1.js
sudo chown www-data:www-data $D/receipt6.js $D/hklist1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P439-UNDONE
