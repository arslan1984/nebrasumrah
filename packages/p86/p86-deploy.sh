#!/bin/bash
set -e
A=/var/www/espocrm; V=$A/client/custom/src/hk-login2.js
[ -f ~/p86-hk-login2.js.bak ] || sudo cp -p $V ~/p86-hk-login2.js.bak
sudo cp ~/p86/hk-login2.js $V; sudo chown www-data:www-data $V
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P86-DEPLOYED
