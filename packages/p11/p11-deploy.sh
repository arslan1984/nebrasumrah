#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p11
C=$A/client/custom/src
M=$A/custom/Espo/Custom/Resources/metadata
[ -f ~/p11-hk-agenthome.js.bak ] || sudo cp -p $C/hk-agenthome.js ~/p11-hk-agenthome.js.bak
sudo mkdir -p $C/views/welcome
sudo cp $S/src/controllers/welcome.js $C/controllers/welcome.js
sudo cp $S/src/views/welcome/index.js $C/views/welcome/index.js
sudo cp $S/src/hk-agenthome.js $C/hk-agenthome.js
sudo cp $S/metadata/clientDefs/Welcome.json $M/clientDefs/Welcome.json
sudo cp $S/metadata/scopes/Welcome.json $M/scopes/Welcome.json
# take the two cards out of the dashboard panel (they now live on the first page after login)
[ -f ~/p9-agent-home5.js.bak ] && sudo cp -p ~/p9-agent-home5.js.bak $C/views/dashlets/agent-home5.js
sudo chown -R www-data:www-data $C/controllers/welcome.js $C/views/welcome $C/hk-agenthome.js $C/views/dashlets/agent-home5.js $M/clientDefs/Welcome.json $M/scopes/Welcome.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php rebuild
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P11-DEPLOYED
