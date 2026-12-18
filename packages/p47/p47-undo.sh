#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p47-bak
sudo cp -p $B/client/custom/src/hk-agenthome.js $A/client/custom/src/hk-agenthome.js
sudo cp -p $B/client/custom/src/views/c-agent-ledger/list.js $A/client/custom/src/views/c-agent-ledger/list.js
N=$(cat $B/nginx.path)
sudo cp -p $B/nginx.orig "$N" && sudo nginx -t && sudo systemctl reload nginx
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P47-UNDONE
