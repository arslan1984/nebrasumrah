#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p128-bak
J=$A/client/custom/src/hk-login2.js; L=$A/client/custom/src/views/c-package/live9.js; W=$A/client/custom/src/views/welcome/index.js
E=$A/custom/Espo/Custom/EntryPoints; K=$A/custom/Espo/Custom/Classes/HotelKurki/Umrah
[ -d $B ] || { echo "No backup found at $B"; exit 1; }
sudo cp $B/hk-login2.js $J; sudo cp $B/live9.js $L; sudo cp $B/welcome-index.js $W; sudo cp $B/CustomRates.php $K/CustomRates.php
sudo rm -f $E/AgentCustom.php
sudo chown www-data:www-data $J $L $W $K/CustomRates.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P128-UNDONE
