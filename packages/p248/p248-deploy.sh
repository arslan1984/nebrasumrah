#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p248; B=$HOME/p248-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
mkdir -p $W
sudo grep -q "HKSHP248" $V/receipt6.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $V/receipt6.js > $W/receipt6.js
python3 $S/p248-patch.py $W/receipt6.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/receipt6.js ] || sudo cp -p $V/receipt6.js $B/receipt6.js
sudo cp $W/receipt6.js $V/receipt6.js; sudo chown www-data:www-data $V/receipt6.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P248-DEPLOYED
