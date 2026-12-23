#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p230-bak; D=$A/client/custom/src
[ -f $B/hk-errmark.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hk-errmark.js $D/hk-errmark.js; sudo cp $B/hotel-kurki-layout.js $D/hotel-kurki-layout.js
sudo chown www-data:www-data $D/hk-errmark.js $D/hotel-kurki-layout.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P230-UNDONE
