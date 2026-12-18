#!/bin/bash
set -e
A=/var/www/espocrm; C=$A/client/custom/src; M=$A/custom/Espo/Custom/Resources/metadata
[ -f ~/p11-hk-agenthome.js.bak ] && sudo cp -p ~/p11-hk-agenthome.js.bak $C/hk-agenthome.js
sudo rm -rf $C/controllers/welcome.js $C/views/welcome $M/clientDefs/Welcome.json $M/scopes/Welcome.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php rebuild
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P11-UNDONE
