#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p363-bak; C=$A/client/custom/src
[ -f $B/hk-agenthome.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hk-agenthome.js $C/hk-agenthome.js; sudo cp $B/hk-badge.js $C/hk-badge.js; sudo chown www-data:www-data $C/hk-agenthome.js $C/hk-badge.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P363-UNDONE
