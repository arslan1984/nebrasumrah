#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p189; B=$HOME/p189-bak
F=$A/client/custom/src/hk-table2.js
if [ ! -d $B ]; then
  [ "$(sudo sha256sum $F | cut -d' ' -f1)" = "4a08e8871ec4d03d53ddc64548b29a511988941c8e7f5874af20a849fda77b58" ] || { echo "STOP: hk-table2.js on the server is not the version this was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/hk-table2.js ] || sudo cp -p $F $B/
sudo cp $S/hk-table2.js $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P189-DEPLOYED
