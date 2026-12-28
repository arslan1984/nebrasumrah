#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p302; B=$HOME/p302-bak; W=$B/w
CS=$A/client/custom/src
CT=$CS/controllers/c-package-booking2.js; HB=$CS/hk-badge.js; VW=$CS/views/c-package-booking/hklist1.js
for f in $CT $HB; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA272" $HB || { echo "STOP: the TBA menu is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKRB302" $HB && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $CT > $W/ctl.js; sudo cat $HB > $W/hk-badge.js
python3 $S/p302-patch.py ctl $W/ctl.js || { echo "STOP: controller patch failed. Nothing changed."; exit 1; }
python3 $S/p302-patch.py nav $W/hk-badge.js || { echo "STOP: menu patch failed. Nothing changed."; exit 1; }
[ -f $B/ctl.js ] || sudo cp -p $CT $B/ctl.js; [ -f $B/hk-badge.js ] || sudo cp -p $HB $B/hk-badge.js
sudo cp $W/ctl.js $CT; sudo cp $W/hk-badge.js $HB; sudo cp $S/files/hklist1.js $VW
sudo chown www-data:www-data $CT $HB $VW
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P302-DEPLOYED
