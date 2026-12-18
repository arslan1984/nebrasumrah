#!/bin/bash
set -e
A=/var/www/espocrm
[ -f ~/p5-hk-login2.js.bak ] || { echo "STOP: no backup found"; exit 1; }
sudo cp -p ~/p5-CustomRates.php.bak $A/custom/Espo/Custom/Classes/HotelKurki/Umrah/CustomRates.php
sudo cp -p ~/p5-offers-index.js.bak $A/client/custom/src/views/hotel-offers/index.js
sudo cp -p ~/p5-hk-login2.js.bak $A/client/custom/src/hk-login2.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P5-UNDONE
