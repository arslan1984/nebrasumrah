#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p330; B=$HOME/p330-bak; W=$B/w
R=$A/client/custom/src/views/c-package/live9.js
sudo test -f $R || { echo "STOP: $R not found. Nothing changed."; exit 1; }
sudo grep -q "HKGS315" $R || { echo "STOP: p315 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKHO330" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $R > $W/live9.js
python3 $S/p330-patch.py $W/live9.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $R $B/live9.js
sudo cp $W/live9.js $R; sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P330-DEPLOYED
