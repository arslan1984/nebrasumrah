#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p6
C=$A/custom/Espo/Custom/Resources/metadata/app/client.json
[ -f ~/p6-client.json.bak ] || sudo cp -p $C ~/p6-client.json.bak
sudo mkdir -p $A/client/custom/res/home
sudo cp $S/src/hk-agenthome.js $A/client/custom/src/hk-agenthome.js
sudo cp $S/res/home/kaaba.jpg $S/res/home/plane.jpg $A/client/custom/res/home/
sudo python3 $S/patch_p6.py $C
sudo python3 -c "import json;json.load(open('$C'))"
sudo chown -R www-data:www-data $A/client/custom/src/hk-agenthome.js $A/client/custom/res/home $C
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P6-DEPLOYED
