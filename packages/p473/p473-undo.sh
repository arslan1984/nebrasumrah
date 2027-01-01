#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p473-bak
for N in hvp hl r6; do [ -f $B/$N.bak ] || { echo "STOP: no backup ($N). Nothing changed."; exit 1; }; done
sudo cp $B/hvp.bak $A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
sudo cp $B/hl.bak $A/client/custom/src/views/c-package-booking/hklist1.js
sudo cp $B/r6.bak $A/client/custom/src/views/c-package-booking/receipt6.js
sudo chown www-data:www-data $A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php $A/client/custom/src/views/c-package-booking/hklist1.js $A/client/custom/src/views/c-package-booking/receipt6.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P473-UNDONE
