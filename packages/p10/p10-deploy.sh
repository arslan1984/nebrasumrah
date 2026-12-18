#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p10
D=$A/client/custom/src/views/dashlets/agent-home5.js
[ -f ~/p10-agent-home5.js.bak ] || sudo cp -p $D ~/p10-agent-home5.js.bak
sudo python3 $S/patch_p10.py $D
sudo chown www-data:www-data $D
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P10-DEPLOYED
