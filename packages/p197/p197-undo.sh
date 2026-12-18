#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p197-bak
V=$A/client/custom/src/views
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/live9.js $V/c-package/live9.js
sudo cp -p $B/receipt6.js $V/c-package-booking/receipt6.js
sudo cp -p $B/review1.js $V/c-package-booking/review1.js
sudo cp -p $B/client.json $A/custom/Espo/Custom/Resources/metadata/app/client.json
sudo rm -f $A/custom/Espo/Custom/EntryPoints/LiveSignal.php $A/client/custom/src/hk-live.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P197-UNDONE
