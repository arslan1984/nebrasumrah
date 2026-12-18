#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p5
P=$A/custom/Espo/Custom/Classes/HotelKurki/Umrah/CustomRates.php
V=$A/client/custom/src/views/hotel-offers/index.js
J=$A/client/custom/src/hk-login2.js
grep -q HKGV3 $J || { echo "STOP: install p4 and p4b first"; exit 1; }
[ -f ~/p5-CustomRates.php.bak ] || sudo cp -p $P ~/p5-CustomRates.php.bak
[ -f ~/p5-offers-index.js.bak ] || sudo cp -p $V ~/p5-offers-index.js.bak
[ -f ~/p5-hk-login2.js.bak ] || sudo cp -p $J ~/p5-hk-login2.js.bak
sudo python3 $S/patch_p5.py php $P
sudo python3 $S/patch_p5.py view $V
sudo python3 $S/patch_p5.py site $J
sudo php -l $P
sudo chown www-data:www-data $P $V $J
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P5-DEPLOYED
