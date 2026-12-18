#!/bin/bash
set -e
A=/var/www/espocrm
C=$A/custom/Espo/Custom/Resources/metadata/app/client.json
[ -f ~/p6-client.json.bak ] && sudo cp -p ~/p6-client.json.bak $C
sudo rm -f $A/client/custom/src/hk-agenthome.js $A/client/custom/res/home/kaaba.jpg $A/client/custom/res/home/plane.jpg
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P6-UNDONE
