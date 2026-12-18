#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p146; B=$HOME/p146-bak
F=$A/client/custom/src/views/c-package-booking/receipt6.js
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(sha $F)" = "476d06138b59f1e17e278f4caf03061d2eb61e4aae28b3bfca6429b947a1bd64" ] || { echo "STOP: receipt6.js on the server is not the version p146 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/receipt6.js ] || sudo cp -p $F $B/
sudo cp $S/receipt6.js $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P146-DEPLOYED
