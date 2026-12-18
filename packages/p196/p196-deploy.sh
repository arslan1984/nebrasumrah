#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p196; B=$HOME/p196-bak
J=$A/custom/Espo/Custom/Classes/Jobs/ReleaseHolds.php
L=$A/client/custom/src/views/c-package-booking/list-record1.js
P=$A/client/custom/src/views/c-package/live9.js
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
chk() { [ "$(g $1)" = "$2" ] || { echo "STOP: $1 on the server is not the version this was built on. Nothing changed."; exit 1; }; }
if [ ! -d $B ]; then
  chk $J c4ba37701ef41e35bfd266033d23532df071211a6b72032227bf9f36a66094ae
  chk $L 86171a88e14edfb3d67f73c2184657b54b19ebd97cf2ca1811a51921818b6bf5
  chk $P 215be288e93cc903f1c19599afb4759f31920d255247ed53e96a500f0508ffbc
fi
php -l $S/ReleaseHolds.php >/dev/null 2>&1 || { echo "STOP: ReleaseHolds.php has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/ReleaseHolds.php ] || sudo cp -p $J $B/
[ -f $B/list-record1.js ] || sudo cp -p $L $B/
[ -f $B/live9.js ] || sudo cp -p $P $B/
sudo cp $S/ReleaseHolds.php $J
sudo cp $S/list-record1.js $L
sudo cp $S/live9.js $P
sudo chown www-data:www-data $J $L $P
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P196-DEPLOYED
