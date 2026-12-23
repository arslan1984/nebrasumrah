#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p226; B=$HOME/p226-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
GL=$A/custom/Espo/Custom/Classes/HotelKurki/Accounting/Gl.php
DJ=$V/dept1.js
sudo grep -q "HKAMEND225" $CT || { echo "STOP: p225 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKBUY226" $CT && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $CT > $W/C.php; sudo cat $DJ > $W/D.js; sudo cat $GL > $W/G.php
python3 $S/p226-patch.py php $W/C.php || { echo "STOP: patch failed. Nothing changed."; exit 1; }
python3 $S/p226-patch.py dept $W/D.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
python3 $S/p226-patch.py gl $W/G.php || { echo "STOP: patch failed. Nothing changed."; exit 1; }
php -l $W/C.php >/dev/null && php -l $W/G.php >/dev/null || { echo "STOP: a patched file has an error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/dept1.js ] || sudo cp -p $DJ $B/dept1.js
[ -f $B/Gl.php ] || sudo cp -p $GL $B/Gl.php
sudo cp $W/C.php $CT; sudo cp $W/D.js $DJ; sudo cp $W/G.php $GL
sudo chown www-data:www-data $CT $DJ $GL
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P226-DEPLOYED
