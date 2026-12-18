#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p64-bak
sudo cp -p $B/list.js $A/client/custom/src/views/c-rate-card/list.js; sudo cp -p $B/index.js $A/client/custom/src/views/exchange-rate/index.js
sudo cp -p $B/HkAlert.php $A/custom/Espo/Custom/Api/HkAlert.php; sudo cp -p $B/hk-alert.js $A/client/custom/src/hk-alert.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo systemctl reload php8.3-fpm
echo P64-UNDONE
