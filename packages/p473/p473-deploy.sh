#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p473; B=$HOME/p473-bak; W=$B/w
F1=$A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
F2=$A/client/custom/src/views/c-package-booking/hklist1.js
F3=$A/client/custom/src/views/c-package-booking/receipt6.js
for F in $F1 $F2 $F3; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKUV473" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
sudo grep -q "HKDL470" $F2 || { echo "STOP: p470 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/hvp.php; sudo cat $F2 > $W/hl.js; sudo cat $F3 > $W/r6.js
python3 $S/p473-patch.py php $W/hvp.php || { echo "STOP: patch failed for HotelVoucherPrint.php. Nothing changed."; exit 1; }
python3 $S/p473-patch.py list $W/hl.js || { echo "STOP: patch failed for hklist1.js. Nothing changed."; exit 1; }
python3 $S/p473-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
php -l $W/hvp.php > /dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/hvp.bak ] || sudo cp -p $F1 $B/hvp.bak
[ -f $B/hl.bak ] || sudo cp -p $F2 $B/hl.bak
[ -f $B/r6.bak ] || sudo cp -p $F3 $B/r6.bak
sudo cp $W/hvp.php $F1; sudo cp $W/hl.js $F2; sudo cp $W/r6.js $F3
sudo chown www-data:www-data $F1 $F2 $F3
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P473-DEPLOYED
