#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p55; B=$HOME/p55-bak
F=client/custom/src/hk-agenthome.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/hk-agenthome.js" ] || sudo cp -p "$A/$F" "$B/hk-agenthome.js"
sudo cp $S/hk-agenthome.js "$A/$F"; sudo chown www-data:www-data "$A/$F"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P55-DEPLOYED
