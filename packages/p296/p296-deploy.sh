#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p296; B=$HOME/p296-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
C=$V/confirm7.js; T1=$V/tba1.js
for f in $C $T1; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA292" $C || { echo "STOP: run p292 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA296" $C && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $C > $W/confirm7.js; sudo cat $T1 > $W/tba1.js
python3 $S/p296-patch.py confirm $W/confirm7.js || { echo "STOP: confirm7 patch failed. Nothing changed."; exit 1; }
python3 $S/p296-patch.py tba1 $W/tba1.js || { echo "STOP: tba1 patch failed. Nothing changed."; exit 1; }
for f in confirm7.js:$C tba1.js:$T1; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/confirm7.js $C; sudo cp $W/tba1.js $T1; sudo chown www-data:www-data $C $T1
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P296-DEPLOYED
