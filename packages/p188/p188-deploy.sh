#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p188; B=$HOME/p188-bak
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
I=$A/custom/Espo/Modules/HotelKurki/Resources/i18n/en_US/CPackageBooking.json
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $V/receipt6.js)" = "8f06de0461ecc712665f9e841126ee8facd1d603dc6916be298d61559c028526" ] || { echo "STOP: receipt6.js on the server is not the p180 version (run p180 first). Nothing changed."; exit 1; }
  case "$(g $V/review1.js)" in 8684c72544b7537587f54357b0d74cfa0e07cc345eec70979b01be9453bc6aa4|3d8266e5d30965366322d86e92a7e525354ccf2969d053fae92bbc229cb76e67) ;; *) echo "STOP: review1.js on the server is not the p184 or p187 version. Nothing changed."; exit 1;; esac
  [ "$(g $CT)" = "668b8ea47518392b619de537dfa189c559b47fde6e40227b8bfbe8d52415d5ef" ] || { echo "STOP: the booking controller on the server is not the p186 version (run p186 first). Nothing changed."; exit 1; }
  [ "$(g $I)" = "5fd7b070de7600715fb0af323bf2aea9881e655b1d191ffa6b2dbbff4dc651ae" ] || { echo "STOP: the CPackageBooking language file on the server is not the p180 version (run p180 first). Nothing changed."; exit 1; }
fi
php -l $S/Controllers/CPackageBooking.php >/dev/null 2>&1 || { echo "STOP: the controller has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/receipt6.js ] || sudo cp -p $V/receipt6.js $B/
[ -f $B/review1.js ] || sudo cp -p $V/review1.js $B/
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/CPackageBooking.json ] || sudo cp -p $I $B/
sudo cp $S/receipt6.js $V/receipt6.js
sudo cp $S/review1.js $V/review1.js
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo cp $S/Meta/i18n/CPackageBooking.json $I
sudo chown www-data:www-data $V/receipt6.js $V/review1.js $CT $I
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P188-DEPLOYED
