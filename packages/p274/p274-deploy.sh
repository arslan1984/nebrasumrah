#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p274; B=$HOME/p274-bak; W=$B/w
L=$A/client/custom/src/views/c-package/live9.js; T1=$A/client/custom/src/views/c-package-booking/tba1.js
for f in $L $T1; do sudo test -f $f || { echo "STOP: $f not found (p271 needed). Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA274" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/live9.js; sudo cat $T1 > $W/tba1.js
python3 $S/p274-patch.py live $W/live9.js || { echo "STOP: live9 patch failed. Nothing changed."; exit 1; }
python3 $S/p274-patch.py tba $W/tba1.js || { echo "STOP: tba1 patch failed. Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $L $B/live9.js; [ -f $B/tba1.js ] || sudo cp -p $T1 $B/tba1.js
sudo cp $W/live9.js $L; sudo cp $W/tba1.js $T1; sudo chown www-data:www-data $L $T1
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P274-DEPLOYED
