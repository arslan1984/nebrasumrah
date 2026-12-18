#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p121; B=$HOME/p121-bak; L=$A/client/custom/src/views/c-package/live9.js; H=$A/client/custom/src/hk-agenthome.js
mkdir -p $B
[ -f $B/live9.js ] || sudo cp -p $L $B/
[ -f $B/hk-agenthome.js ] || sudo cp -p $H $B/
sudo cp $S/live9.js $L; sudo chown www-data:www-data $L
sudo cp $S/hk-agenthome.js $H; sudo chown www-data:www-data $H
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P121-DEPLOYED
