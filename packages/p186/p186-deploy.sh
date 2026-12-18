#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p186; B=$HOME/p186-bak
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $CT)" = "23644a73f6926d351e831c06f07039fb8c3fd00b6693183419244b786bb0eb93" ] || { echo "STOP: the booking controller on the server is not the p185 version (run p185 first). Nothing changed."; exit 1; }
fi
php -l $S/Controllers/CPackageBooking.php >/dev/null 2>&1 || { echo "STOP: the controller has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo chown www-data:www-data $CT
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P186-DEPLOYED
