#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p156; B=$HOME/p156-bak
H=$A/custom/Espo/Custom/Hooks/CPackageBooking/Portal.php
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
if [ ! -d $B ]; then
  [ "$(sudo sha256sum $H | cut -d' ' -f1)" = "c4c6b29d0f7807ceb036a652e4808cec7ef9daefc28caeb64d18b9229366d86d" ] || { echo "STOP: Portal.php on the server is not the expected version. Nothing changed."; exit 1; }
  [ "$(sudo sha256sum $CT | cut -d' ' -f1)" = "3807c71980267885b9ef58f40d9039e8a3059d088d8ffb5b0f81d3e9761fe6f8" ] || { echo "STOP: run p154 and p155 first. Nothing changed."; exit 1; }
fi
php -l $S/Hooks/Portal.php >/dev/null 2>&1 || { echo "STOP: the file has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/Portal.php ] || sudo cp -p $H $B/
sudo cp $S/Hooks/Portal.php $H
sudo chown www-data:www-data $H
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P156-DEPLOYED
