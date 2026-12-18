#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p41-bak
cd $B && find . -type f | while read f; do sudo cp -p "$B/$f" "$A/$f"; done
sudo chown www-data:www-data $A/custom/Espo/Custom/Classes/HotelKurki/Umrah/CustomRates.php $A/client/custom/src/hk-login2.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P41-UNDONE
