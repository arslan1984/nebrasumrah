#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p18; C=$A/client/custom/src
sudo test -f $C/hk-agentfix.js || { echo "MISSING hk-agentfix.js - nothing changed"; exit 1; }
[ -f ~/p18-hk-agentfix.js.bak ] || sudo cp -p $C/hk-agentfix.js ~/p18-hk-agentfix.js.bak
sudo cp $S/src/hk-agentfix.js $C/hk-agentfix.js
sudo chown www-data:www-data $C/hk-agentfix.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P18-DEPLOYED
