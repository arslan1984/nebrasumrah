#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p501; B=$HOME/p501-bak; W=$B/w
FR=$A/client/custom/src/views/c-package-booking/receipt6.js
FA=$A/client/custom/src/hk-agentfix.js
for F in $FR $FA; do sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTG501" $FR && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKPV500" $FR || { echo "STOP: p500 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKDQ484" $FA || { echo "STOP: p484 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $FR > $W/r6.js; sudo cat $FA > $W/af.js
python3 $S/p501-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
python3 $S/p501-patch.py agentfix $W/af.js || { echo "STOP: patch failed for hk-agentfix.js. Nothing changed."; exit 1; }
[ -f $B/r6.bak ] || sudo cp -p $FR $B/r6.bak
[ -f $B/af.bak ] || sudo cp -p $FA $B/af.bak
sudo cp $W/r6.js $FR; sudo cp $W/af.js $FA
sudo chown www-data:www-data $FR $FA
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P501-DEPLOYED
