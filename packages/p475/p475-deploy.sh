#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p475; B=$HOME/p475-bak; W=$B/w
F1=$A/client/custom/src/views/c-package-booking/hklist1.js
F2=$A/client/custom/src/views/c-package-booking/receipt6.js
for F in $F1 $F2; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKCV475" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
sudo grep -q "HKUV473" $F1 || { echo "STOP: p473 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKUV473" $F2 || { echo "STOP: p473 is not installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/hl.js; sudo cat $F2 > $W/r6.js
python3 $S/p475-patch.py list $W/hl.js || { echo "STOP: patch failed for hklist1.js. Nothing changed."; exit 1; }
python3 $S/p475-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
[ -f $B/hl.bak ] || sudo cp -p $F1 $B/hl.bak
[ -f $B/r6.bak ] || sudo cp -p $F2 $B/r6.bak
sudo cp $W/hl.js $F1; sudo cp $W/r6.js $F2
sudo chown www-data:www-data $F1 $F2
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P475-DEPLOYED
