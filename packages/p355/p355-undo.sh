#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p355-bak; L=$A/client/custom/src/hk-grlock.js
[ -f $B/hk-grlock.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hk-grlock.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P355-UNDONE
