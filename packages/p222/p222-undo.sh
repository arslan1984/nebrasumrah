#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p222-bak
[ -f $B/list-record1.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/list-record1.js $A/client/custom/src/views/c-package-booking/list-record1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
echo P222-UNDONE
