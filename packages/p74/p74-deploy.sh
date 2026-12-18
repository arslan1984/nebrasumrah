#!/bin/bash
set -e
A=/var/www/espocrm; V=$A/client/custom/src/views/c-package/live9.js
[ -f ~/p74-live9.js.bak ] || sudo cp -p $V ~/p74-live9.js.bak
sudo cp ~/p74/live9.js $V; sudo chown www-data:www-data $V
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P74-DEPLOYED
