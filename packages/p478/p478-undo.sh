#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p478-bak
[ -f $B/r6.bak ] && [ -f $B/hvp.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp -p $B/r6.bak $A/client/custom/src/views/c-package-booking/receipt6.js
sudo cp -p $B/hvp.bak $A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P478-UNDONE
