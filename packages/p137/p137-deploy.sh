#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p137; B=$HOME/p137-bak; AH=$A/client/custom/src/hk-agenthome.js
if [ ! -f $B/hk-agenthome.js ]; then
  X=$(sudo sha256sum $AH | cut -d' ' -f1); OK=0
  for h in  87c0a67431c7222885d613763ea73ea73dce44febb8d6d427cf37f62a67f17a5 6a5f9f18aad45bf1a80420a3df02e7bb43cc626016f14182b8f7a8c7ec3cdf7c 7a17cc18b8ba1199d39c1d29ec0bc5482a6a2f21486cfd93c7397e466ea06fb7; do [ "$X" = "$h" ] && OK=1; done
  [ $OK = 1 ] || { echo "STOP: hk-agenthome.js on the server is not the version p137 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B; [ -f $B/hk-agenthome.js ] || sudo cp -p $AH $B/
sudo cp $S/hk-agenthome.js $AH; sudo chown www-data:www-data $AH
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P137-DEPLOYED
