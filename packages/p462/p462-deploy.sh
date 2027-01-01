#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p462; B=$HOME/p462-bak; W=$B/w
F1=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
F2=$A/client/custom/src/views/c-package-booking/hklist1.js
for F in $F1 $F2; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKPH462" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
sudo grep -q "HKPI461" $F1 || { echo "STOP: p461 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/cpb.php; sudo cat $F2 > $W/hl.js
python3 $S/p462-patch.py php $W/cpb.php || { echo "STOP: patch failed for CPackageBooking.php. Nothing changed."; exit 1; }
python3 $S/p462-patch.py list $W/hl.js || { echo "STOP: patch failed for hklist1.js. Nothing changed."; exit 1; }
php -l $W/cpb.php > /dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/cpb.bak ] || sudo cp -p $F1 $B/cpb.bak
[ -f $B/hl.bak ] || sudo cp -p $F2 $B/hl.bak
sudo cp $W/cpb.php $F1; sudo cp $W/hl.js $F2
sudo chown www-data:www-data $F1 $F2
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P462-DEPLOYED
