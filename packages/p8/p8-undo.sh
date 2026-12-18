#!/bin/bash
set -e
A=/var/www/espocrm
[ -f ~/p8-agent-home2.js.bak ] && sudo cp -p ~/p8-agent-home2.js.bak $A/client/custom/src/views/dashlets/agent-home2.js
[ -f ~/p8-hk-agenthome.js.bak ] && sudo cp -p ~/p8-hk-agenthome.js.bak $A/client/custom/src/hk-agenthome.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P8-UNDONE
