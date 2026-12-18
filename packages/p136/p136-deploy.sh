#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p136; B=$HOME/p136-bak; AH=$A/client/custom/src/hk-agenthome.js
if [ ! -f $B/hk-agenthome.js ]; then
  X=$(sudo sha256sum $AH | cut -d' ' -f1)
  [ "$X" = "87c0a67431c7222885d613763ea73ea73dce44febb8d6d427cf37f62a67f17a5" ] || [ "$X" = "6a5f9f18aad45bf1a80420a3df02e7bb43cc626016f14182b8f7a8c7ec3cdf7c" ] || { echo "STOP: hk-agenthome.js on the server is not the version p136 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B; [ -f $B/hk-agenthome.js ] || sudo cp -p $AH $B/
sudo cp $S/hk-agenthome.js $AH; sudo chown www-data:www-data $AH
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P136-DEPLOYED
