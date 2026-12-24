#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p260-bak; F=$A/client/custom/src/views/c-package-booking/queue1.js
[ -f $B/queue1.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/queue1.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P260-UNDONE
