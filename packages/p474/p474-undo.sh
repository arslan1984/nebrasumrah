#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p474-bak
[ -f $B/hvp.bak ] && [ -f $B/ctl.bak ] && [ -f $B/r6.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp -p $B/hvp.bak $A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
sudo cp -p $B/ctl.bak $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp -p $B/r6.bak $A/client/custom/src/views/c-package-booking/receipt6.js
sudo rm -f $A/custom/Espo/Custom/Classes/HotelKurki/UvLink.php $A/custom/Espo/Custom/EntryPoints/PublicUv.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P474-UNDONE
