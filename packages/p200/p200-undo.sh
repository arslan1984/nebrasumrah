#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p200-bak; V=$A/client/custom/src
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/hk-live.js $V/hk-live.js
sudo cp -p $B/client.json $A/custom/Espo/Custom/Resources/metadata/app/client.json
sudo rm -f $V/hk-laptop.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P200-UNDONE
