#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p345; B=$HOME/p345-bak; W=$B/w; R=$A/client/custom/src/views/c-package-booking/receipt6.js
sudo test -f $R || { echo "STOP: $R not found. Nothing changed."; exit 1; }
sudo grep -q "HKTH344" $R || { echo "STOP: p344 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGC345" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $R > $W/receipt6.js
python3 $S/p345-patch.py $W/receipt6.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/receipt6.js ] || sudo cp -p $R $B/receipt6.js
sudo cp $W/receipt6.js $R; sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P345-DEPLOYED
