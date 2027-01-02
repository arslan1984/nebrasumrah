#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p503; B=$HOME/p503-bak; W=$B/w
FR=$A/client/custom/src/views/c-package-booking/receipt6.js
for F in $FR; do sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKCL503" $FR && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKPV500" $FR || { echo "STOP: p500 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $FR > $W/r6.js
python3 $S/p503-patch.py $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
[ -f $B/r6.bak ] || sudo cp -p $FR $B/r6.bak
sudo cp $W/r6.js $FR
sudo chown www-data:www-data $FR
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P503-DEPLOYED
