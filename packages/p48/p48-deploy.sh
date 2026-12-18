#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p48; B=$HOME/p48-bak
V=client/custom/src/views/c-agent-ledger/list.js
sudo test -f "$A/$V" || { echo "MISSING $V - nothing changed"; exit 1; }
mkdir -p "$B/$(dirname $V)"
[ -f "$B/$V" ] || sudo cp -p "$A/$V" "$B/$V"
sudo cp "$S/src/list.js" "$A/$V"
sudo chown www-data:www-data "$A/$V"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P48-DEPLOYED
