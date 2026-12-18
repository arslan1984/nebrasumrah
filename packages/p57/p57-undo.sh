#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p57-bak
sudo cp -p "$B/list.js" "$A/client/custom/src/views/c-rate-card/list.js"; sudo cp -p "$B/routes.json" "$A/custom/Espo/Custom/Resources/routes.json"
sudo rm -f $A/custom/Espo/Custom/Api/HkRateUse.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild && sudo systemctl reload php8.3-fpm
echo P57-UNDONE
