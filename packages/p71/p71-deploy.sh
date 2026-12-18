#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p71; B=$HOME/p71-bak; CJ=$A/client/custom/src
sudo test -f "$CJ/hk-alert.js" || { echo "MISSING hk-alert.js - install p69 and p70 first, nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/hk-alert.js" ] || sudo cp -p $CJ/hk-alert.js "$B/hk-alert.js"
sudo cp $S/hk-alert.js $CJ/hk-alert.js; sudo chown www-data:www-data $CJ/hk-alert.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P71-DEPLOYED
