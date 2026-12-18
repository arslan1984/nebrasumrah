#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p191; B=$HOME/p191-bak
V=$A/client/custom/src/views/c-package-booking
PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
I=$A/custom/Espo/Modules/HotelKurki/Resources/i18n/en_US/CPackageBooking.json
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $V/receipt6.js)" = "4582d4f89b063b13691a48ab701e3a7fed281ddbec203b479703bf1960338b17" ] || { echo "STOP: receipt6.js on the server is not the p188 version (run p188 first). Nothing changed."; exit 1; }
  [ "$(g $I)" = "20c5466dfe9ad5098fe95fc4adf4058d134b3b58b9e1251bfcd6f5d84f6ff438" ] || { echo "STOP: the CPackageBooking language file on the server is not the p188 version (run p188 first). Nothing changed."; exit 1; }
  [ "$(g $V/list-record1.js)" = "1c3f983133cc25fb3416d1fc1fb2e56a3bc208c64cc1b44d62eda70d472fe9cb" ] || { echo "STOP: list-record1.js on the server is not the version this was built on. Nothing changed."; exit 1; }
  [ "$(g $V/confirm7.js)" = "fac13b777195a02344e6f281d42b281a498e48bb6c1ca992eaa51946176aa14c" ] || { echo "STOP: confirm7.js on the server is not the version this was built on. Nothing changed."; exit 1; }
  [ "$(g $PR)" = "16ec689330610b18f28e44c2325e9052d2ba3a6d793de050e1dc7f3127b04e8e" ] || { echo "STOP: Prepare.php on the server is not the version this was built on. Nothing changed."; exit 1; }
fi
php -l $S/Hooks/Prepare.php >/dev/null 2>&1 || { echo "STOP: Prepare.php has an error. Nothing changed."; exit 1; }
mkdir -p $B
for f in receipt6.js list-record1.js confirm7.js; do [ -f $B/$f ] || sudo cp -p $V/$f $B/; done
[ -f $B/Prepare.php ] || sudo cp -p $PR $B/
[ -f $B/CPackageBooking.json ] || sudo cp -p $I $B/
sudo cp $S/receipt6.js $S/list-record1.js $S/confirm7.js $V/
sudo cp $S/Hooks/Prepare.php $PR
sudo cp $S/Meta/i18n/CPackageBooking.json $I
sudo chown www-data:www-data $V/receipt6.js $V/list-record1.js $V/confirm7.js $PR $I
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P191-DEPLOYED
