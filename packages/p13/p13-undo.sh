#!/bin/bash
set -e
A=/var/www/espocrm; C=$A/client/custom/src
[ -f ~/p13-hk-agentfix.js.bak ] && sudo cp -p ~/p13-hk-agentfix.js.bak $C/hk-agentfix.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P13-UNDONE
