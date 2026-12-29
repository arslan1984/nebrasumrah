#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p323; B=$HOME/p323-bak; W=$B/w
R=$A/client/custom/src/views/c-package-booking/hklist1.js
sudo test -f $R || { echo "STOP: $R not found. Nothing changed."; exit 1; }
sudo grep -q "HKTG322" $R || { echo "STOP: p322 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKTG323" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $R > $W/hklist1.js
python3 $S/p323-patch.py $W/hklist1.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/hklist1.js ] || sudo cp -p $R $B/hklist1.js
sudo cp $W/hklist1.js $R; sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P323-DEPLOYED
