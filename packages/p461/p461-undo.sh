#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p461-bak
for N in cpb c7 d1; do [ -f $B/$N.bak ] || { echo "STOP: no backup ($N). Nothing changed."; exit 1; }; done
sudo cp $B/cpb.bak $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp $B/c7.bak $A/client/custom/src/views/c-package-booking/confirm7.js
sudo cp $B/d1.bak $A/client/custom/src/views/c-package-booking/dept1.js
sudo chown www-data:www-data $A/custom/Espo/Custom/Controllers/CPackageBooking.php $A/client/custom/src/views/c-package-booking/confirm7.js $A/client/custom/src/views/c-package-booking/dept1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo "P461-UNDONE (saved passport photos in data/hk-passports were left in place)"
