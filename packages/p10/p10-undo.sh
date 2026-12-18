#!/bin/bash
set -e
A=/var/www/espocrm
[ -f ~/p10-agent-home5.js.bak ] && sudo cp -p ~/p10-agent-home5.js.bak $A/client/custom/src/views/dashlets/agent-home5.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P10-UNDONE
