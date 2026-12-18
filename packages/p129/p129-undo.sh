#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p129-bak; L=$A/client/custom/src/views/c-air-group/live3.js
[ -f $B/live3.js ] || { echo "No backup found at $B"; exit 1; }
sudo cp $B/live3.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P129-UNDONE
