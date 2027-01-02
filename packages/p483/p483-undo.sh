#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p483-bak
[ -f $B/hl.bak ] && [ -f $B/af.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp -p $B/hl.bak $A/client/custom/src/views/c-package-booking/hklist1.js
sudo cp -p $B/af.bak $A/client/custom/src/hk-agentfix.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P483-UNDONE
