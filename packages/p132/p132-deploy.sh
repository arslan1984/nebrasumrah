#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p132; B=$HOME/p132-bak; AH=$A/client/custom/src/hk-agenthome.js
if [ ! -f $B/hk-agenthome.js ]; then
  [ "$(sudo sha256sum $AH | cut -d' ' -f1)" = "6f1565c1c04eb65c54d0de1720f6a002f7e6fc9ca15d57af2bca2bea3f7f7c13" ] || { echo "STOP: hk-agenthome.js on the server is not the p131 version. Nothing changed."; exit 1; }
fi
mkdir -p $B; [ -f $B/hk-agenthome.js ] || sudo cp -p $AH $B/
sudo cp $S/hk-agenthome.js $AH; sudo chown www-data:www-data $AH
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P132-DEPLOYED
