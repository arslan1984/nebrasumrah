#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p230; B=$HOME/p230-bak; D=$A/client/custom/src
EXP_E=2210d94f52da; EXP_L=a4bf7134f2c3
SE=$(sudo sha256sum $D/hk-errmark.js | cut -c1-12); SL=$(sudo sha256sum $D/hotel-kurki-layout.js | cut -c1-12)
if [ "$SE" = "$(sha256sum $S/hk-errmark.js | cut -c1-12)" ] && [ "$SL" = "$(sha256sum $S/hotel-kurki-layout.js | cut -c1-12)" ]; then echo "STOP: already installed. Nothing changed."; exit 1; fi
[ "$SE" = "$EXP_E" ] && [ "$SL" = "$EXP_L" ] || { echo "STOP: the server files are not the ones I checked ($SE $SL). Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/hk-errmark.js ] || sudo cp -p $D/hk-errmark.js $B/hk-errmark.js
[ -f $B/hotel-kurki-layout.js ] || sudo cp -p $D/hotel-kurki-layout.js $B/hotel-kurki-layout.js
sudo cp $S/hk-errmark.js $D/hk-errmark.js; sudo cp $S/hotel-kurki-layout.js $D/hotel-kurki-layout.js
sudo chown www-data:www-data $D/hk-errmark.js $D/hotel-kurki-layout.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P230-DEPLOYED
