#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p185; B=$HOME/p185-bak
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $CT)" = "0d007c75ea1dd21f5fe8dc8ff5f58f151a2ac926d788e3e95c0ca3b3d66b1b71" ] || { echo "STOP: the booking controller on the server is not the p184 version (run p184 first). Nothing changed."; exit 1; }
fi
php -l $S/Controllers/CPackageBooking.php >/dev/null 2>&1 || { echo "STOP: the controller has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo chown www-data:www-data $CT
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P185-DEPLOYED
