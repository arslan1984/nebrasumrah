#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p273; B=$HOME/p273-bak
F=$A/client/custom/src/views/c-package-booking/tbapick1.js
sudo test -f $F || { echo "STOP: run p271 first. Nothing changed."; exit 1; }
sudo grep -q "allLots" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $B; [ -f $B/tbapick1.js ] || sudo cp -p $F $B/tbapick1.js
sudo cp $S/tbapick1.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P273-DEPLOYED
