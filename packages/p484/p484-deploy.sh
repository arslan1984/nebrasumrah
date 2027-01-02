#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p484; B=$HOME/p484-bak; W=$B/w
F=$A/client/custom/src/hk-agentfix.js
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKDQ484" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKDP483" $F || { echo "STOP: p483 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F > $W/af.js
python3 $S/p484-patch.py agentfix $W/af.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/af.bak ] || sudo cp -p $F $B/af.bak
sudo cp $W/af.js $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P484-DEPLOYED
