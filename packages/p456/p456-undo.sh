#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p456-bak; F=$A/client/custom/src/hk-grlock.js
[ -f $B/js.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/js.bak $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P456-UNDONE
