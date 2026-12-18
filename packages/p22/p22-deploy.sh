#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p22; B=$HOME/p22-bak
Q=$A/custom/Espo/Custom/Classes/HotelKurki/Accounting/Quote.php; J=$A/client/custom/src/views/c-hotel-voucher/panels/price-breakdown.js
for f in $Q $J; do sudo test -f "$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
mkdir -p $B
[ -f $B/Quote.php ] || sudo cp -p $Q $B/Quote.php
[ -f $B/price-breakdown.js ] || sudo cp -p $J $B/price-breakdown.js
sudo APP=$A python3 $S/patch_p22.py
sudo php -l $Q
sudo chown www-data:www-data $Q $J
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P22-DEPLOYED
