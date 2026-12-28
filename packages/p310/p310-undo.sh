#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p310-bak; HB=$A/client/custom/src/hk-badge.js
[ -f $B/hk-badge.js ] || { echo "STOP: no backup. Nothing changed."; exit 1; }
sudo cp $B/hk-badge.js $HB; sudo chown www-data:www-data $HB
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P310-UNDONE
