#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p56; B=$HOME/p56-bak
F=client/custom/src/views/c-rate-card/list.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/list.js" ] || sudo cp -p "$A/$F" "$B/list.js"
sudo cp $S/ratecard-list.js "$A/$F"; sudo chown www-data:www-data "$A/$F"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P56-DEPLOYED
