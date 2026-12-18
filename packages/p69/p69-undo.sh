#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p69-bak
sudo cp -p $B/HkAlert.php $A/custom/Espo/Custom/Api/HkAlert.php; sudo cp -p $B/hk-alert.js $A/client/custom/src/hk-alert.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo rm -f $A/custom/Espo/Custom/EntryPoints/PublicAlert.php; cd $A && sudo -u www-data php command.php clear-cache && sudo systemctl reload php8.3-fpm
echo P69-UNDONE
