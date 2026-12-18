#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p183; B=$HOME/p183-bak
V=$A/client/custom/src/views/c-package-booking
H=$A/custom/Espo/Custom/Hooks/CPackageBooking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $V/confirm7.js)" = "9ccbb2bed5527a926544caf22812e14f11d8359ff22c32188a5580eba368cfde" ] || { echo "STOP: confirm7.js on the server is not the version p183 was built on. Nothing changed."; exit 1; }
  [ "$(g $H/Prepare.php)" = "a3af1f24121a3acb90726644857c78de4abdf1820b7e17120b2b4cf71574869b" ] || { echo "STOP: Prepare.php on the server is not the version p183 was built on. Nothing changed."; exit 1; }
  [ "$(g $H/Portal.php)" = "9ed859297fcff5c30bfb0bc49ab3b796eae57bbd34767707674c2a020440d96c" ] || { echo "STOP: Portal.php on the server is not the version p183 was built on. Nothing changed."; exit 1; }
  [ "$(g $CT)" = "2e07df6b117bbb7342892c2d9d0b066ef2828b7152ec676c5a97a6d0b8aecb8d" ] || { echo "STOP: the booking controller on the server is not the p182 version (run p182 first). Nothing changed."; exit 1; }
  [ "$(g $V/review1.js)" = "81049d6c8ab5f6633755cc162eae73447a06fb4c29995702a84c014656c492aa" ] || { echo "STOP: review1.js on the server is not the p182 version (run p182 first). Nothing changed."; exit 1; }
  [ "$(g $V/list-record1.js)" = "4d40f7f3c488d3bafe39b28ca5e3cfe009bd72a0d2ba681be98d773e5537b726" ] || { echo "STOP: list-record1.js on the server is not the p182 version (run p182 first). Nothing changed."; exit 1; }
fi
for f in Hooks/Prepare.php Hooks/Portal.php Controllers/CPackageBooking.php; do php -l $S/$f >/dev/null 2>&1 || { echo "STOP: $f has an error. Nothing changed."; exit 1; }; done
mkdir -p $B
[ -f $B/confirm7.js ] || sudo cp -p $V/confirm7.js $B/
[ -f $B/review1.js ] || sudo cp -p $V/review1.js $B/
[ -f $B/list-record1.js ] || sudo cp -p $V/list-record1.js $B/
[ -f $B/Prepare.php ] || sudo cp -p $H/Prepare.php $B/
[ -f $B/Portal.php ] || sudo cp -p $H/Portal.php $B/
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
sudo cp $S/confirm7.js $V/confirm7.js
sudo cp $S/review1.js $V/review1.js
sudo cp $S/list-record1.js $V/list-record1.js
sudo cp $S/Hooks/Prepare.php $H/Prepare.php
sudo cp $S/Hooks/Portal.php $H/Portal.php
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo chown www-data:www-data $V/confirm7.js $V/review1.js $V/list-record1.js $H/Prepare.php $H/Portal.php $CT
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P183-DEPLOYED
