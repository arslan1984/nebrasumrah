#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p130; B=$HOME/p130-bak
V=$A/client/custom/src/views; BK=$V/c-package-booking/book6.js; L9=$V/c-package/live9.js; AH=$A/client/custom/src/hk-agenthome.js
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -f $B/book6.js ]; then
  [ "$(sha $BK)" = "8e05004781a75fdecf4cc3d2ff23bb03223ae84700e4c25c3aaf3dcd7db876ff" ] || { echo "STOP: book6.js on the server is not the version p130 was built on. Nothing changed."; exit 1; }
  [ "$(sha $AH)" = "9886fcbee21b3f97d12d2975f091d1f7b240ab4f91529785ff7da13ee9f27313" ] || { echo "STOP: hk-agenthome.js on the server is not the version p130 was built on. Nothing changed."; exit 1; }
  X=$(sha $L9)
  [ "$X" = "70cd3e975dd4196f7f0cf3f09be354044d49664e40af3beaf7b4e53ad7b845a8" ] || [ "$X" = "c2ffd5c8db2b87b76f7eea4b9f78174ae0063dd18c47b236086ac46cd25fc8de" ] || { echo "STOP: live9.js on the server is not the version p130 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
for f in "$BK" "$L9" "$AH"; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
sudo cp $S/book6.js $BK; sudo cp $S/live9.js $L9; sudo cp $S/hk-agenthome.js $AH
sudo chown www-data:www-data $BK $L9 $AH
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P130-DEPLOYED
