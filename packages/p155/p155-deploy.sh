#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p155; B=$HOME/p155-bak
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
if [ ! -d $B ]; then
  [ "$(sudo sha256sum $CT | cut -d' ' -f1)" = "e45874809d6ae31c4b99f7c239028035d9a87759d683274beaad5f70f6c63c90" ] || { echo "STOP: the controller on the server is not the p154 version (run p154 first). Nothing changed."; exit 1; }
fi
php -l $S/Controllers/CPackageBooking.php >/dev/null 2>&1 || { echo "STOP: the file has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/CPackageBooking.php ] || sudo cp -p $CT $B/
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo chown www-data:www-data $CT
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P155-DEPLOYED
