#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p475-bak
[ -f $B/hl.bak ] && [ -f $B/r6.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp -p $B/hl.bak $A/client/custom/src/views/c-package-booking/hklist1.js
sudo cp -p $B/r6.bak $A/client/custom/src/views/c-package-booking/receipt6.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P475-UNDONE
