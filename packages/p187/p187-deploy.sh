#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p187; B=$HOME/p187-bak
V=$A/client/custom/src/views/c-package-booking
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $V/review1.js)" = "8684c72544b7537587f54357b0d74cfa0e07cc345eec70979b01be9453bc6aa4" ] || { echo "STOP: review1.js on the server is not the p184 version (run p184 first). Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/review1.js ] || sudo cp -p $V/review1.js $B/
sudo cp $S/review1.js $V/review1.js
sudo chown www-data:www-data $V/review1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P187-DEPLOYED
