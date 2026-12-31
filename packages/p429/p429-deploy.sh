#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p429; B=$HOME/p429-bak; W=$B/w
declare -A F=( [receipt]=$A/client/custom/src/views/c-package-booking/receipt6.js [ctl]=$A/custom/Espo/Custom/Controllers/CPackageBooking.php )
KEYS="receipt ctl"; N=$A/custom/Espo/Custom/Classes/HotelKurki/UrTransport.php
for k in $KEYS; do
  sudo test -f ${F[$k]} || { echo "STOP: ${F[$k]} not found. Nothing changed."; exit 1; }
  sudo grep -q "HKTS428" ${F[$k]} || { echo "STOP: p428 is not installed yet. Deploy p428 first. Nothing changed."; exit 1; }
  sudo grep -q "HKHS429" ${F[$k]} && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W
for k in $KEYS; do sudo cat ${F[$k]} > $W/$k.work; python3 $S/p429-patch.py $k $W/$k.work || { echo "STOP: patch failed for $k (the file differs from what was expected). Nothing changed."; exit 1; }; done
php -l $W/ctl.work >/dev/null && php -l $S/UrTransport.php >/dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/UrTransport.bak ] || sudo cp -p $N $B/UrTransport.bak
for k in $KEYS; do [ -f $B/$k.bak ] || sudo cp -p ${F[$k]} $B/$k.bak; done
for k in $KEYS; do sudo cp $W/$k.work ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
sudo cp $S/UrTransport.php $N; sudo chown www-data:www-data $N
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P429-DEPLOYED
