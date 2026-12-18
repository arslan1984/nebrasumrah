#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p131; B=$HOME/p131-bak; D=$A/client/custom/src
AH=$D/hk-agenthome.js; PX=$D/hk-pax3.js
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -f $B/hk-pax3.js ]; then
  [ "$(sha $AH)" = "e66bffa7cbbdd00ac4db32c00129bf4819ae8313c586b4540e3b9f7ed14351f4" ] || { echo "STOP: hk-agenthome.js on the server is not the p130 version. Nothing changed."; exit 1; }
  [ "$(sha $PX)" = "7a87ddf56dbb11153eee963eb489b0216a8e8296b1c9c005a0c457542ec600c5" ] || { echo "STOP: hk-pax3.js on the server is not the version p131 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
for f in "$AH" "$PX"; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
sudo cp $S/hk-agenthome.js $AH; sudo cp $S/hk-pax3.js $PX; sudo chown www-data:www-data $AH $PX
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P131-DEPLOYED
