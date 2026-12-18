#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p142; B=$HOME/p142-bak; PX=$A/client/custom/src/hk-pax3.js
if [ ! -f $B/hk-pax3.js ]; then
  X=$(sudo sha256sum $PX | cut -d' ' -f1)
  [ "$X" = "870999e497fddda325611e5d834fe68c7c9da070f34ab481a50ba2f27110fb63" ] || [ "$X" = "b55f7fc84c45d1efe35c9f2afe6c849107090de6190c16448a4376070a369f13" ] || { echo "STOP: hk-pax3.js on the server is not the version p142 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B; [ -f $B/hk-pax3.js ] || sudo cp -p $PX $B/
sudo cp $S/hk-pax3.js $PX; sudo chown www-data:www-data $PX
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P142-DEPLOYED
