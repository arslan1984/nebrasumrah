#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p46-bak
sudo cp -p $B/custom/Espo/Custom/Resources/metadata/clientDefs/CAgentLedger.json $A/custom/Espo/Custom/Resources/metadata/clientDefs/CAgentLedger.json
sudo rm -f $A/client/custom/src/views/c-agent-ledger/list.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P46-UNDONE
