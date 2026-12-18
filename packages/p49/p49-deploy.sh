#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p49; B=$HOME/p49-bak
F=client/custom/src/hk-agenthome.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B/$(dirname $F)"; [ -f "$B/$F" ] || sudo cp -p "$A/$F" "$B/$F"
sudo APP=$A python3 $S/patch_p49.py
sudo chown www-data:www-data "$A/$F"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P49-DEPLOYED
