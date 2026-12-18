#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p158; B=$HOME/p158-bak
V=$A/client/custom/src/views/c-package-booking
PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $V/confirm7.js)" = "55fe366b08c6dd28c1619540e509c178d34ee7d27759859ba7c071566e4cc463" ] || { echo "STOP: confirm7.js on the server is not the p157 version (run p157 first). Nothing changed."; exit 1; }
  [ "$(g $PR)" = "36a35ad26dccdb521d8f4bd381abe07f6d8bdbc84d0a5666199ef18fa78656d1" ] || { echo "STOP: Prepare.php on the server is not the p157 version (run p157 first). Nothing changed."; exit 1; }
  [ "$(g $V/reserve7.js)" = "19c86e97c7e73f56294c9b68d63a6a91a5e244f6590ab300fc8df2657426eeb3" ] || { echo "STOP: reserve7.js on the server is not the p154 version. Nothing changed."; exit 1; }
  [ "$(g $V/receipt6.js)" = "939bfdad2fee81ffc6e07240b5c1bfa35649391ac1ceea4d34011742cfe8d2f1" ] || { echo "STOP: receipt6.js on the server is not the p154 version. Nothing changed."; exit 1; }
fi
php -l $S/Hooks/Prepare.php >/dev/null 2>&1 || { echo "STOP: Prepare.php has an error. Nothing changed."; exit 1; }
mkdir -p $B
for f in confirm7.js reserve7.js receipt6.js; do [ -f $B/$f ] || sudo cp -p $V/$f $B/; done
[ -f $B/Prepare.php ] || sudo cp -p $PR $B/
sudo cp $S/confirm7.js $S/reserve7.js $S/receipt6.js $V/
sudo cp $S/Hooks/Prepare.php $PR
sudo chown www-data:www-data $V/confirm7.js $V/reserve7.js $V/receipt6.js $PR
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P158-DEPLOYED
