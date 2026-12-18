#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p59; B=$HOME/p59-bak
F=client/custom/src/views/c-rate-card/list.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/list.js" ] || sudo cp -p "$A/$F" "$B/list.js"
sudo APP=$A python3 $S/patch_p59.py
sudo chown www-data:www-data "$A/$F"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P59-DEPLOYED
