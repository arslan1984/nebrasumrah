#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p60; B=$HOME/p60-bak
HU=custom/Espo/Custom/Api/HkRateUse.php
sudo test -f "$A/$HU" || { echo "MISSING $HU - nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/HkRateUse.php" ] || sudo cp -p "$A/$HU" "$B/HkRateUse.php"
sudo cp $S/php/HkRateUse.php $A/$HU; sudo chown www-data:www-data $A/$HU
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P60-DEPLOYED
