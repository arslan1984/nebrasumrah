#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p164; B=$HOME/p164-bak
F=$A/client/custom/src/views/c-package/live9.js
if [ ! -d $B ]; then
  [ "$(sudo sha256sum $F | cut -d' ' -f1)" = "41273dd6773dcb685d0818c3f8486d03c2f16643793952704419973b90fdb132" ] || { echo "STOP: live9.js on the server is not the version p164 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/live9.js ] || sudo cp -p $F $B/
sudo cp $S/live9.js $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P164-DEPLOYED
