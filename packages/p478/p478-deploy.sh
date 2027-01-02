#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p478; B=$HOME/p478-bak; W=$B/w
F1=$A/client/custom/src/views/c-package-booking/receipt6.js
F2=$A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
for F in $F1 $F2; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKUT478" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
sudo grep -q "HKUI477" $F1 || { echo "STOP: p477 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKUV474" $F2 || { echo "STOP: p474 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/r6.js; sudo cat $F2 > $W/hvp.php
python3 $S/p478-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
python3 $S/p478-patch.py php $W/hvp.php || { echo "STOP: patch failed for HotelVoucherPrint.php. Nothing changed."; exit 1; }
php -l $W/hvp.php > /dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/r6.bak ] || sudo cp -p $F1 $B/r6.bak
[ -f $B/hvp.bak ] || sudo cp -p $F2 $B/hvp.bak
sudo cp $W/r6.js $F1; sudo cp $W/hvp.php $F2
sudo chown www-data:www-data $F1 $F2
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P478-DEPLOYED
