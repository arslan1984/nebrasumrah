#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p133; B=$HOME/p133-bak; L=$A/client/custom/src/views/c-package-booking/book6.js
if [ ! -f $B/book6.js ]; then
  [ "$(sudo sha256sum $L | cut -d' ' -f1)" = "7f096e9cea2fc9309544110c2415611f502138ee21973ea0ed818d49bb5babdd" ] || { echo "STOP: book6.js on the server is not the p130 version. Nothing changed."; exit 1; }
fi
mkdir -p $B; [ -f $B/book6.js ] || sudo cp -p $L $B/
sudo cp $S/book6.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P133-DEPLOYED
