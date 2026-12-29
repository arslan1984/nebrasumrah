#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p326-bak
R=$A/client/custom/src/hk-badge.js
[ -f $B/hk-badge.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hk-badge.js $R; sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P326-UNDONE
