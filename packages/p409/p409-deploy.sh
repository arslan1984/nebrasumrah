#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p409; B=$HOME/p409-bak; W=$B/w; V=$A/client/custom/src/views; H=$A/custom/Espo/Custom
KEYS="grlock hklist confirm receipt tba1 live reserve tba prepare"
declare -A F=( [grlock]=$A/client/custom/src/hk-grlock.js [hklist]=$V/c-package-booking/hklist1.js [confirm]=$V/c-package-booking/confirm7.js [receipt]=$V/c-package-booking/receipt6.js [tba1]=$V/c-package-booking/tba1.js [live]=$V/c-package/live9.js [reserve]=$V/c-package-booking/reserve7.js [tba]=$H/Classes/HotelKurki/Tba.php [prepare]=$H/Hooks/CPackageBooking/Prepare.php )
for k in $KEYS; do
  sudo test -f ${F[$k]} || { echo "STOP: ${F[$k]} not found. Nothing changed."; exit 1; }
  sudo grep -q "HKHD409" ${F[$k]} && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W
for k in $KEYS; do sudo cat ${F[$k]} > $W/$k.work; python3 $S/p409-patch.py $k $W/$k.work || { echo "STOP: patch failed for $k (the file differs from what was expected). Nothing changed."; exit 1; }; done
php -l $W/tba.work >/dev/null && php -l $W/prepare.work >/dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
for k in $KEYS; do [ -f $B/$k.bak ] || sudo cp -p ${F[$k]} $B/$k.bak; done
for k in $KEYS; do sudo cp $W/$k.work ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P409-DEPLOYED
