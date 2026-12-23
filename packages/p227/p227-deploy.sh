#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p227; B=$HOME/p227-bak; W=$B/w
F=$A/client/custom/src/views/my-team/index3.js
sudo grep -q "HKSUBAPP220" $F || { echo "STOP: p220 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKRIGHTSBTN227" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/i.js
python3 $S/p227-patch.py $W/i.js || { echo "STOP: patch failed. Nothing changed."; exit 1; }
[ -f $B/index3.js ] || sudo cp -p $F $B/index3.js
sudo cp $W/i.js $F; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P227-DEPLOYED
