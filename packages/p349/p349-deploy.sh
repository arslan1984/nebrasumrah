#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p349; B=$HOME/p349-bak; W=$B/w; L=$A/client/custom/src/views/c-package-booking/receipt6.js
sudo test -f $L || { echo "STOP: $L not found. Nothing changed."; exit 1; }
sudo grep -q "HKTH344" $L || { echo "STOP: p344 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKNB349" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/receipt6.js
python3 $S/p349-patch.py $W/receipt6.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/receipt6.js ] || sudo cp -p $L $B/receipt6.js
sudo cp $W/receipt6.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P349-DEPLOYED
