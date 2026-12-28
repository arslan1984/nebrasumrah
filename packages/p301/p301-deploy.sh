#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p301; B=$HOME/p301-bak; W=$B/w
V=$A/client/custom/src/views
L=$V/c-package/live9.js; C=$V/c-package-booking/confirm7.js; T1=$V/c-package-booking/tba1.js
for f in $L $C $T1; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA296" $C || { echo "STOP: run p296 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA301" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/live9.js; sudo cat $C > $W/confirm7.js; sudo cat $T1 > $W/tba1.js
python3 $S/p301-patch.py live $W/live9.js || { echo "STOP: live9 patch failed. Nothing changed."; exit 1; }
python3 $S/p301-patch.py view $W/confirm7.js || { echo "STOP: confirm7 patch failed. Nothing changed."; exit 1; }
python3 $S/p301-patch.py view $W/tba1.js || { echo "STOP: tba1 patch failed. Nothing changed."; exit 1; }
for f in live9.js:$L confirm7.js:$C tba1.js:$T1; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/live9.js $L; sudo cp $W/confirm7.js $C; sudo cp $W/tba1.js $T1; sudo chown www-data:www-data $L $C $T1
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P301-DEPLOYED
