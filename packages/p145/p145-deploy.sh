#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p145; B=$HOME/p145-bak
BK=$A/client/custom/src/views/c-package-booking/book6.js
PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
AV=$A/custom/Espo/Custom/Hooks/CPackageBooking/AutoVoucher.php
OQ=$A/custom/Espo/Custom/Classes/HotelKurki/Umrah/OwnQuote.php
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(sha $BK)" = "3dfc6fd40c465583335d336f86eb1ec6132a18320af6339f3dd6431aefeeaa0d" ] || { echo "STOP: book6.js on the server is not the p144 version (run p144 first). Nothing changed."; exit 1; }
  [ "$(sha $PR)" = "f1db36bf2c31d15427fb7d1e7d13bd3bd451bf666cfd121de34522d7d94646c0" ] || { echo "STOP: Prepare.php on the server is not the p144 version (run p144 first). Nothing changed."; exit 1; }
  [ "$(sha $AV)" = "e87b5e76def2eb81e556e97fda6a4ae3d0fd17bc641e9d182f97b89428ffec47" ] || { echo "STOP: AutoVoucher.php on the server is not the version p145 was built on. Nothing changed."; exit 1; }
  [ "$(sha $CT)" = "416a4f888fc65f1b4ed50d09d5a39122402c04d9894796015555eff87d2855f2" ] || { echo "STOP: the CPackageBooking controller on the server is not the version p145 was built on. Nothing changed."; exit 1; }
fi
for f in Prepare.php AutoVoucher.php Classes/OwnQuote.php Controllers/CPackageBooking.php book6.js; do php -l $S/$f >/dev/null 2>&1 || [ "${f##*.}" = "js" ] || { echo "STOP: $f has an error. Nothing changed."; exit 1; }; done
mkdir -p $B
[ -f $B/book6.js ] || sudo cp -p $BK $B/
[ -f $B/Prepare.php ] || sudo cp -p $PR $B/
[ -f $B/AutoVoucher.php ] || sudo cp -p $AV $B/
[ -f $B/CPackageBooking.php ] || sudo cp -p $CT $B/
sudo cp $S/book6.js $BK
sudo cp $S/Prepare.php $PR
sudo cp $S/AutoVoucher.php $AV
sudo cp $S/Classes/OwnQuote.php $OQ
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo chown www-data:www-data $BK $PR $AV $OQ $CT
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P145-DEPLOYED
