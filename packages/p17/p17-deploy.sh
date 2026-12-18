#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p17; B=$HOME/p17-bak; C=$A/client/custom/src; H=$A/custom/Espo/Custom
for f in $C/views/c-package-booking/receipt6.js $C/views/c-group-booking/receipt2.js $H/Resources/routes.json $H/Hooks/CPackageBooking/Credit.php; do
  sudo test -f "$f" || { echo "MISSING $f - nothing changed"; exit 1; }
done
mkdir -p $B
for f in views/c-package-booking/receipt6.js views/c-group-booking/receipt2.js hk-agentfix.js; do mkdir -p $B/$(dirname $f); [ -f $B/$f ] || sudo cp -p $C/$f $B/$f; done
[ -f $B/routes.json ] || sudo cp -p $H/Resources/routes.json $B/routes.json
sudo APP=$A python3 $S/patch_p17.py
sudo mkdir -p $H/Api
sudo cp $S/php/Api/HkPay.php $H/Api/HkPay.php
sudo cp $S/php/Hooks/CPackageBooking/AutoPay.php $H/Hooks/CPackageBooking/AutoPay.php
sudo mkdir -p $H/Hooks/CGroupBooking
sudo cp $S/php/Hooks/CGroupBooking/AutoPay.php $H/Hooks/CGroupBooking/AutoPay.php
sudo cp $S/src/hk-agentfix.js $C/hk-agentfix.js
sudo chown -R www-data:www-data $H/Api $H/Hooks $H/Resources/routes.json $C/views/c-package-booking $C/views/c-group-booking $C/hk-agentfix.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php rebuild && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P17-DEPLOYED
