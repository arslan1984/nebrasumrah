#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p134; B=$HOME/p134-bak; AH=$A/client/custom/src/hk-agenthome.js
if [ ! -f $B/hk-agenthome.js ]; then
  [ "$(sudo sha256sum $AH | cut -d' ' -f1)" = "87c0a67431c7222885d613763ea73ea73dce44febb8d6d427cf37f62a67f17a5" ] || { echo "STOP: hk-agenthome.js on the server is not the p132 version. Nothing changed."; exit 1; }
fi
mkdir -p $B; [ -f $B/hk-agenthome.js ] || sudo cp -p $AH $B/
sudo cp $S/hk-agenthome.js $AH; sudo chown www-data:www-data $AH
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P134-DEPLOYED
