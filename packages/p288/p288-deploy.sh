#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p288; B=$HOME/p288-bak; W=$B/w
L=$A/client/custom/src/views/c-package/live9.js
R=$A/client/custom/src/views/c-package-booking/reserve7.js
sudo test -f $L || { echo "STOP: $L not found. Nothing changed."; exit 1; }
sudo test -f $R || { echo "STOP: $R not found. Nothing changed."; exit 1; }
sudo grep -q "HKTBA286" $L || { echo "STOP: run p286 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA287" $L && { echo "STOP: p287 is installed. Run p287-undo.sh first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA288" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $L > $W/live9.js
sudo cat $R > $W/reserve7.js
python3 $S/p288-patch.py $W/live9.js || { echo "STOP: live9 patch failed. Nothing changed."; exit 1; }
python3 $S/p288-patch-r.py $W/reserve7.js || { echo "STOP: reserve7 patch failed. Nothing changed."; exit 1; }
[ -f $B/live9.js ] || sudo cp -p $L $B/live9.js
[ -f $B/reserve7.js ] || sudo cp -p $R $B/reserve7.js
sudo cp $W/live9.js $L; sudo chown www-data:www-data $L
sudo cp $W/reserve7.js $R; sudo chown www-data:www-data $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P288-DEPLOYED
