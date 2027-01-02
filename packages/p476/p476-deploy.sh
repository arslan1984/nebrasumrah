#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p476; B=$HOME/p476-bak; W=$B/w
F1=$A/client/custom/src/hk-qr.js
F2=$A/custom/Espo/Custom/Classes/HotelKurki/UvLink.php
F3=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
F4=$A/client/custom/src/views/c-package-booking/receipt6.js
for F in $F1 $F2 $F3 $F4; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKUD476" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
sudo grep -q "HKUV474" $F3 || { echo "STOP: p474 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKUV474" $F4 || { echo "STOP: p474 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/qr.js; sudo cat $F2 > $W/link.php; sudo cat $F3 > $W/ctl.php; sudo cat $F4 > $W/r6.js
python3 $S/p476-patch.py qr $W/qr.js || { echo "STOP: patch failed for hk-qr.js. Nothing changed."; exit 1; }
python3 $S/p476-patch.py link $W/link.php || { echo "STOP: patch failed for UvLink.php. Nothing changed."; exit 1; }
python3 $S/p476-patch.py ctl $W/ctl.php || { echo "STOP: patch failed for CPackageBooking.php. Nothing changed."; exit 1; }
python3 $S/p476-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
php -l $W/link.php > /dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
php -l $W/ctl.php > /dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/qr.bak ] || sudo cp -p $F1 $B/qr.bak
[ -f $B/link.bak ] || sudo cp -p $F2 $B/link.bak
[ -f $B/ctl.bak ] || sudo cp -p $F3 $B/ctl.bak
[ -f $B/r6.bak ] || sudo cp -p $F4 $B/r6.bak
sudo cp $W/qr.js $F1; sudo cp $W/link.php $F2; sudo cp $W/ctl.php $F3; sudo cp $W/r6.js $F4
sudo chown www-data:www-data $F1 $F2 $F3 $F4
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P476-DEPLOYED
