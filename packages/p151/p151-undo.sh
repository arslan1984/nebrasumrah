#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p151-bak
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/receipt6.js $A/client/custom/src/views/c-package-booking/receipt6.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P151-UNDONE
