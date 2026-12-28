#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p318; B=$HOME/p318-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking; M=$A/client/custom/src/hk-grlock.js
F="reserve7 confirm7 receipt6 hklist1"
for n in $F; do sudo test -f $V/$n.js || { echo "STOP: $n.js not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKGS317" $V/confirm7.js || { echo "STOP: p317 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGR318" $V/confirm7.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
for n in $F; do sudo cat $V/$n.js > $W/$n.js; done
python3 $S/p318-patch.py reserve $W/reserve7.js || { echo "STOP: passenger screen patch failed. Nothing changed."; exit 1; }
python3 $S/p318-patch.py confirm $W/confirm7.js || { echo "STOP: confirm patch failed. Nothing changed."; exit 1; }
python3 $S/p318-patch.py receipt $W/receipt6.js || { echo "STOP: receipt patch failed. Nothing changed."; exit 1; }
python3 $S/p318-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
for n in $F; do [ -f $B/$n.js ] || sudo cp -p $V/$n.js $B/$n.js; done
for n in $F; do sudo cp $W/$n.js $V/$n.js; sudo chown www-data:www-data $V/$n.js; done
sudo cp $S/hk-grlock.js $M; sudo chown www-data:www-data $M
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P318-DEPLOYED
