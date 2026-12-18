#!/bin/bash
set -e
A=/var/www/espocrm; V=$A/client/custom/src/hk-ask.js
[ -f ~/p79-hk-ask.js.bak ] || sudo cp -p $V ~/p79-hk-ask.js.bak
sudo cp ~/p79/hk-ask.js $V; sudo chown www-data:www-data $V
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P79-DEPLOYED
