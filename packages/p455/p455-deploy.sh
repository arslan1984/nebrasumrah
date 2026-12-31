#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p455; B=$HOME/p455-bak; W=$B/w; D=$A/client/custom/src/views/c-package-booking
declare -A F=( [js]=$D/reserve7.js [rc]=$D/receipt6.js ); KEYS="js rc"
for k in $KEYS; do
  sudo test -f ${F[$k]} || { echo "STOP: ${F[$k]} not found. Nothing changed."; exit 1; }
  sudo grep -q "HKQC455" ${F[$k]} && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
sudo grep -q "HKQG454" ${F[js]} || { echo "STOP: p454 is not installed. Nothing changed."; exit 1; }
mkdir -p $W
for k in $KEYS; do sudo cat ${F[$k]} > $W/$k.work; python3 $S/p455-patch.py $k $W/$k.work || { echo "STOP: patch failed for $k. Nothing changed."; exit 1; }; done
for k in $KEYS; do [ -f $B/$k.bak ] || sudo cp -p ${F[$k]} $B/$k.bak; done
for k in $KEYS; do sudo cp $W/$k.work ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P455-DEPLOYED
