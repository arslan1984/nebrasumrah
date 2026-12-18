#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p45; B=$HOME/p45-bak
F=client/custom/src/hk-agenthome.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B/$(dirname $F)"; [ -f "$B/$F" ] || sudo cp -p "$A/$F" "$B/$F"
sudo APP=$A python3 $S/patch_p45.py
sudo chown -R www-data:www-data $A/client/custom/src
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P45-DEPLOYED
