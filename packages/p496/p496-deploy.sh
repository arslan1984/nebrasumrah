#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p496; B=$HOME/p496-bak; W=$B/w
FR=$A/client/custom/src/views/c-package-booking/receipt6.js
FL=$A/client/custom/src/views/c-package-booking/hklist1.js
for F in $FR $FL; do sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKDR496" $FR && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKWM494" $FR || { echo "STOP: p494 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKDP483" $FL || { echo "STOP: p483 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $FR > $W/r6.js; sudo cat $FL > $W/hl.js
python3 $S/p496-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
python3 $S/p496-patch.py list $W/hl.js || { echo "STOP: patch failed for hklist1.js. Nothing changed."; exit 1; }
[ -f $B/r6.bak ] || sudo cp -p $FR $B/r6.bak
[ -f $B/hl.bak ] || sudo cp -p $FL $B/hl.bak
sudo cp $W/r6.js $FR; sudo cp $W/hl.js $FL
sudo chown www-data:www-data $FR $FL
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P496-DEPLOYED
