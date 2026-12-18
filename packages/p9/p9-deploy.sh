#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p9
D=$A/client/custom/src/views/dashlets/agent-home5.js
[ -f ~/p9-agent-home5.js.bak ] || sudo cp -p $D ~/p9-agent-home5.js.bak
sudo python3 $S/patch_p9.py $D
sudo chown www-data:www-data $D
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P9-DEPLOYED
