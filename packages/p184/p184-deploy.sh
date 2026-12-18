#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p184; B=$HOME/p184-bak
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
R2=$A/client/custom/src/controllers/c-package-booking2.js
UD=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/User.json
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $CT)" = "c97a01f26660df0ecf2e6cb5a5f809bb807b27d0cdbce045e7d6662ba62ce73f" ] || { echo "STOP: the booking controller on the server is not the p183 version (run p183 first). Nothing changed."; exit 1; }
  [ "$(g $V/review1.js)" = "cdc88797d195647b16a33a40b9cf84bcd4d58e82426ff0b8711ee9e8b2119fc7" ] || { echo "STOP: review1.js on the server is not the p183 version (run p183 first). Nothing changed."; exit 1; }
  [ "$(g $R2)" = "f0906c80609429f60ac3ced56ac1827ed7fc61e62076b0086ec81fff8c83790d" ] || { echo "STOP: the booking route file on the server is not the p182 version (run p182 first). Nothing changed."; exit 1; }
  [ "$(g $UD)" = "9f2ede4de447aba0f5753efff0bdc0fd53d050812f73010af7bc0ae3de4bd5fe" ] || { echo "STOP: the User field file on the server is not the p182 version (run p182 first). Nothing changed."; exit 1; }
fi
php -l $S/Controllers/CPackageBooking.php >/dev/null 2>&1 || { echo "STOP: the controller has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/review1.js ] || sudo cp -p $V/review1.js $B/
[ -f $B/c-package-booking2.js ] || sudo cp -p $R2 $B/
[ -f $B/User.json ] || sudo cp -p $UD $B/
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo cp $S/review1.js $V/review1.js
sudo cp $S/rights1.js $V/rights1.js
sudo cp $S/c-package-booking2.js $R2
sudo cp $S/Meta/entityDefs/User.json $UD
sudo chown www-data:www-data $CT $V/review1.js $V/rights1.js $R2 $UD
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P184-DEPLOYED
