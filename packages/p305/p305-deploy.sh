#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p305; B=$HOME/p305-bak
VW=$A/client/custom/src/views/c-package-booking/hklist1.js
sudo test -f $VW || { echo "STOP: run p302 first. Nothing changed."; exit 1; }
sudo grep -q "HKRB305" $VW && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $B; [ -f $B/hklist1.js ] || sudo cp -p $VW $B/hklist1.js
sudo cp $S/hklist1.js $VW; sudo chown www-data:www-data $VW
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P305-DEPLOYED
