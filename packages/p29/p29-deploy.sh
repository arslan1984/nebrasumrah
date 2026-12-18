#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p29; B=$HOME/p29-bak; F=$A/client/custom/src/views/my-team/index3.js
sudo test -f "$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p $B
[ -f $B/index3.js ] || sudo cp -p $F $B/index3.js
sudo APP=$A python3 $S/patch_p29.py
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P29-DEPLOYED
