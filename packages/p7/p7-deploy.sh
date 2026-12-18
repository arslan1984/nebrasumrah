#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p7
C=$A/custom/Espo/Custom/Resources/metadata/app/client.json
[ -f ~/p7-client.json.bak ] || sudo cp -p $C ~/p7-client.json.bak
sudo cp $S/src/hk-agentfix.js $A/client/custom/src/hk-agentfix.js
sudo python3 $S/patch_p7.py $C
sudo python3 -c "import json;json.load(open('$C'))"
sudo chown www-data:www-data $A/client/custom/src/hk-agentfix.js $C
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P7-DEPLOYED
