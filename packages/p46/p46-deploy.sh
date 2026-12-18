#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p46; B=$HOME/p46-bak
CD=custom/Espo/Custom/Resources/metadata/clientDefs/CAgentLedger.json
V=client/custom/src/views/c-agent-ledger/list.js
sudo test -f "$A/$CD" || { echo "MISSING $CD - nothing changed"; exit 1; }
mkdir -p "$B/$(dirname $CD)"; [ -f "$B/$CD" ] || sudo cp -p "$A/$CD" "$B/$CD"
sudo mkdir -p "$A/$(dirname $V)"
sudo cp "$S/src/list.js" "$A/$V"
sudo APP=$A python3 $S/patch_p46.py
sudo chown -R www-data:www-data "$A/client/custom/src/views/c-agent-ledger" "$A/$CD"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P46-DEPLOYED
