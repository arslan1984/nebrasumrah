#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p22-bak
sudo cp -p $B/Quote.php $A/custom/Espo/Custom/Classes/HotelKurki/Accounting/Quote.php
sudo cp -p $B/price-breakdown.js $A/client/custom/src/views/c-hotel-voucher/panels/price-breakdown.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P22-UNDONE
