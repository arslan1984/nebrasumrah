#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p8
D=$A/client/custom/src/views/dashlets/agent-home2.js
[ -f ~/p8-agent-home2.js.bak ] || sudo cp -p $D ~/p8-agent-home2.js.bak
[ -f ~/p8-hk-agenthome.js.bak ] || sudo cp -p $A/client/custom/src/hk-agenthome.js ~/p8-hk-agenthome.js.bak
sudo python3 $S/patch_p8.py $D
sudo cp $S/src/hk-agenthome.js $A/client/custom/src/hk-agenthome.js
sudo chown www-data:www-data $D $A/client/custom/src/hk-agenthome.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P8-DEPLOYED
