#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p62-bak
sudo cp -p "$B/routes.json" "$A/custom/Espo/Custom/Resources/routes.json"; sudo cp -p "$B/client.json" "$A/custom/Espo/Custom/Resources/metadata/app/client.json"
sudo rm -f $A/custom/Espo/Custom/Api/HkAlert.php $A/client/custom/src/hk-alert.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild && sudo systemctl reload php8.3-fpm
echo P62-UNDONE
