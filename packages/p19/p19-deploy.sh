#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p19; B=$HOME/p19-bak; C=$A/client/custom/src; H=$A/custom/Espo/Custom
for f in $C/views/c-package-booking/receipt6.js $C/views/c-group-booking/receipt2.js $H/Api/HkPay.php; do
  sudo test -f "$f" || { echo "MISSING $f (deploy p17 first) - nothing changed"; exit 1; }
done
mkdir -p $B/views/c-package-booking $B/views/c-group-booking
[ -f $B/views/c-package-booking/receipt6.js ] || sudo cp -p $C/views/c-package-booking/receipt6.js $B/views/c-package-booking/receipt6.js
[ -f $B/views/c-group-booking/receipt2.js ] || sudo cp -p $C/views/c-group-booking/receipt2.js $B/views/c-group-booking/receipt2.js
[ -f $B/HkPay.php ] || sudo cp -p $H/Api/HkPay.php $B/HkPay.php
sudo APP=$A python3 $S/patch_p19.py
sudo cp $S/php/Api/HkPay.php $H/Api/HkPay.php
sudo chown www-data:www-data $H/Api/HkPay.php $C/views/c-package-booking/receipt6.js $C/views/c-group-booking/receipt2.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P19-DEPLOYED
