#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p485-bak
for f in uv pu qr r6; do [ -f $B/$f.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }; done
sudo cp -p $B/uv.bak $A/custom/Espo/Custom/Classes/HotelKurki/UvLink.php
sudo cp -p $B/pu.bak $A/custom/Espo/Custom/EntryPoints/PublicUv.php
sudo cp -p $B/qr.bak $A/client/custom/src/hk-qr.js
sudo cp -p $B/r6.bak $A/client/custom/src/views/c-package-booking/receipt6.js
sudo rm -f $A/custom/Espo/Custom/EntryPoints/V.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P485-UNDONE
