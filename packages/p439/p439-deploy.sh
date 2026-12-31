#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p439; B=$HOME/p439-bak; W=$B/w
D=$A/client/custom/src/views/c-package-booking
declare -A F=( [receipt]=$D/receipt6.js [list]=$D/hklist1.js )
KEYS="receipt list"
for k in $KEYS; do
  sudo test -f ${F[$k]} || { echo "STOP: ${F[$k]} not found. Nothing changed."; exit 1; }
  sudo grep -q "HKTB439" ${F[$k]} && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W
for k in $KEYS; do sudo cat ${F[$k]} > $W/$k.work; python3 $S/p439-patch.py $k $W/$k.work || { echo "STOP: patch failed for $k (the file differs from what was expected). Nothing changed."; exit 1; }; done
for k in $KEYS; do [ -f $B/$k.bak ] || sudo cp -p ${F[$k]} $B/$k.bak; done
for k in $KEYS; do sudo cp $W/$k.work ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P439-DEPLOYED
