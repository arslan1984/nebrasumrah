#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p429-bak
declare -A F=( [receipt]=$A/client/custom/src/views/c-package-booking/receipt6.js [ctl]=$A/custom/Espo/Custom/Controllers/CPackageBooking.php )
[ -f $B/receipt.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
for k in "${!F[@]}"; do sudo cp $B/$k.bak ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
sudo cp $B/UrTransport.bak $A/custom/Espo/Custom/Classes/HotelKurki/UrTransport.php; sudo chown www-data:www-data $A/custom/Espo/Custom/Classes/HotelKurki/UrTransport.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P429-UNDONE
