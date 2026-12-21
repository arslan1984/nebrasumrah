#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p201; B=$HOME/p201-bak
V=$A/client/custom/src; CJ=$A/custom/Espo/Custom/Resources/metadata/app/client.json
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  X="$(g $V/hk-live.js)"; [ "$X" = "33c76dc734bde4996fd3cd19376f8e09c40714bbd0f3dbc76193e0339de6fce2" ] || [ "$X" = "dd7b3eb7e532421eedc6eae23cead15adead6de606b9ce6b2bc46e1f2476d92f" ] || { echo "STOP: hk-live.js on the server is not the version this was built on (p197 first). Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/hk-live.js ] || sudo cp -p $V/hk-live.js $B/
[ -f $B/client.json ] || sudo cp -p $CJ $B/
sudo cp $S/hk-live.js $V/hk-live.js; sudo cp $S/hk-laptop.js $V/hk-laptop.js
sudo cp $CJ /tmp/p201-client.json; sudo chown "$(id -u):$(id -g)" /tmp/p201-client.json
python3 $S/p201-addscript.py /tmp/p201-client.json
sudo cp /tmp/p201-client.json $CJ; rm -f /tmp/p201-client.json
sudo chown www-data:www-data $V/hk-live.js $V/hk-laptop.js $CJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P200-DEPLOYED
