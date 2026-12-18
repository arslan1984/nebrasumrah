#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p190; B=$HOME/p190-bak
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
RS=$A/custom/Espo/Custom/Classes/HotelKurki/RoomService.php
UB=$A/custom/Espo/Custom/Classes/HotelKurki/UbHold.php
HK=$A/custom/Espo/Custom/Hooks/CPackageBooking/Hold.php
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $CT)" = "f61e9e3330a1680001e455385f17887314c1c2aec83df8b1dab826a060cae392" ] || { echo "STOP: the booking controller on the server is not the p188 version (run p188 first). Nothing changed."; exit 1; }
  [ "$(g $V/review1.js)" = "159e260e7bdd4f7835d35f04523242c03390959b9861a12e480091051488aede" ] || { echo "STOP: review1.js on the server is not the p188 version (run p188 first). Nothing changed."; exit 1; }
  [ "$(g $RS)" = "cf1566a18e7faf4efacfb6ae166e5323078df40c91ab48adf3b7e71f6d6169e5" ] || { echo "STOP: RoomService.php on the server is not the version this was built on. Nothing changed."; exit 1; }
  [ "$(g $ED)" = "ea3f8f915d533b503f33b2f7accecc6d588b570b3921fd634f631b0b1a90d651" ] || { echo "STOP: the booking field file on the server is not the p182 version. Nothing changed."; exit 1; }
fi
for f in $S/Controllers/CPackageBooking.php $S/Classes/RoomService.php $S/Classes/UbHold.php $S/Hooks/Hold.php; do
  php -l $f >/dev/null 2>&1 || { echo "STOP: $f has an error. Nothing changed."; exit 1; }
done
mkdir -p $B
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/review1.js ] || sudo cp -p $V/review1.js $B/
[ -f $B/RoomService.php ] || sudo cp -p $RS $B/
[ -f $B/CPackageBooking.json ] || sudo cp -p $ED $B/
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo cp $S/review1.js $V/review1.js
sudo cp $S/Classes/RoomService.php $RS
sudo cp $S/Classes/UbHold.php $UB
sudo cp $S/Hooks/Hold.php $HK
sudo cp $S/Meta/CPackageBooking.json $ED
sudo chown www-data:www-data $CT $V/review1.js $RS $UB $HK $ED
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P190-DEPLOYED
