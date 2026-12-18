#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p157; B=$HOME/p157-bak
V=$A/client/custom/src/views/c-package-booking/confirm7.js
PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
if [ ! -d $B ]; then
  [ "$(sudo sha256sum $V | cut -d' ' -f1)" = "16200a899d2e03a676e6554d971d990157afc57edbfa7204dcf575b1ff710ab3" ] || { echo "STOP: confirm7.js on the server is not the p154 version (run p154 first). Nothing changed."; exit 1; }
  [ "$(sudo sha256sum $PR | cut -d' ' -f1)" = "b3fc3f4af7094375c890cbdcad9b20c4bce9624e8eadb5f1ec1a7e7319b5231b" ] || { echo "STOP: Prepare.php on the server is not the p154 version (run p154 first). Nothing changed."; exit 1; }
fi
php -l $S/Hooks/Prepare.php >/dev/null 2>&1 || { echo "STOP: Prepare.php has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/confirm7.js ] || sudo cp -p $V $B/
[ -f $B/Prepare.php ] || sudo cp -p $PR $B/
sudo cp $S/confirm7.js $V
sudo cp $S/Hooks/Prepare.php $PR
sudo chown www-data:www-data $V $PR
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P157-DEPLOYED
