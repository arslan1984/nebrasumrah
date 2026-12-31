#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p445; B=$HOME/p445-bak; W=$B/w
declare -A F=( [receipt]=$A/client/custom/src/views/c-package-booking/receipt6.js )
KEYS="receipt"
for k in $KEYS; do
  sudo test -f ${F[$k]} || { echo "STOP: ${F[$k]} not found. Nothing changed."; exit 1; }
  sudo grep -q "HKLB444" ${F[$k]} || { echo "STOP: p444 is not installed yet. Nothing changed."; exit 1; }
  sudo grep -q "HKLC445" ${F[$k]} && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W
for k in $KEYS; do sudo cat ${F[$k]} > $W/$k.work; python3 $S/p445-patch.py $W/$k.work || { echo "STOP: patch failed for $k (the file differs from what was expected). Nothing changed."; exit 1; }; done
for k in $KEYS; do [ -f $B/$k.bak ] || sudo cp -p ${F[$k]} $B/$k.bak; done
for k in $KEYS; do sudo cp $W/$k.work ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P445-DEPLOYED
