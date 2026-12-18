#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p141; B=$HOME/p141-bak; D=$A/client/custom/src; BK=$D/views/c-package-booking/book6.js; PX=$D/hk-pax3.js
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -f $B/book6.js ]; then
  [ "$(sha $BK)" = "bf7c5d4a2a337c3c8d9c72600cf3d4f2859b110ffdba49d92c1c8c4e6ab026b3" ] || { echo "STOP: book6.js on the server is not the p140 version. Nothing changed."; exit 1; }
  [ "$(sha $PX)" = "870999e497fddda325611e5d834fe68c7c9da070f34ab481a50ba2f27110fb63" ] || { echo "STOP: hk-pax3.js on the server is not the p131 version. Nothing changed."; exit 1; }
fi
mkdir -p $B; [ -f $B/book6.js ] || sudo cp -p $BK $B/; [ -f $B/hk-pax3.js ] || sudo cp -p $PX $B/
sudo cp $S/book6.js $BK; sudo cp $S/hk-pax3.js $PX; sudo chown www-data:www-data $BK $PX
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P141-DEPLOYED
