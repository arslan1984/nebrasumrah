#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p314; B=$HOME/p314-bak; W=$B/w
HB=$A/client/custom/src/hk-badge.js; VW=$A/client/custom/src/views/c-package-booking/hklist1.js
for f in $HB $VW; do sudo test -f $f || { echo "STOP: $f not found (run p302 first). Nothing changed."; exit 1; }; done
sudo test -f $A/client/custom/src/views/c-package-booking/tba1.js || { echo "STOP: tba1.js missing. Nothing changed."; exit 1; }
sudo grep -q "HKGR314" $HB && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $HB > $W/hk-badge.js
python3 $S/p314-patch.py $W/hk-badge.js || { echo "STOP: menu patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-badge.js ] || sudo cp -p $HB $B/hk-badge.js; [ -f $B/hklist1.js ] || sudo cp -p $VW $B/hklist1.js
sudo cp $W/hk-badge.js $HB; sudo cp $S/hklist1.js $VW; sudo chown www-data:www-data $HB $VW
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P314-DEPLOYED
