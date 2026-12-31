#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p453; B=$HOME/p453-bak; W=$B/w
declare -A F=( [js]=$A/client/custom/src/views/c-package-booking/reserve7.js [prep]=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php )
KEYS="js prep"
for k in $KEYS; do
  sudo test -f ${F[$k]} || { echo "STOP: ${F[$k]} not found. Nothing changed."; exit 1; }
  sudo grep -q "HKQB453" ${F[$k]} && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
sudo grep -q "HKQR452" ${F[js]} || { echo "STOP: p452 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
for k in $KEYS; do sudo cat ${F[$k]} > $W/$k.work; python3 $S/p453-patch.py $k $W/$k.work || { echo "STOP: patch failed for $k (the file differs from what was expected). Nothing changed."; exit 1; }; done
php -l $W/prep.work >/dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
for k in $KEYS; do [ -f $B/$k.bak ] || sudo cp -p ${F[$k]} $B/$k.bak; done
for k in $KEYS; do sudo cp $W/$k.work ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P453-DEPLOYED
