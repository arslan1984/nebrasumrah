#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p239; B=$HOME/p239-bak; W=$B/w
D=$A/client/custom/src/views
F1=$D/c-package/live9.js; F2=$D/c-air-group/live3.js; F3=$D/c-package-booking/receipt6.js
mkdir -p $W
for f in $F1 $F2 $F3; do sudo grep -q "HKPIPE239" $f && { echo "STOP: already installed. Nothing changed."; exit 1; }; done
for f in $F1 $F2 $F3; do
  b=$(basename $f); sudo cat $f > $W/$b
  python3 $S/p239-patch.py $W/$b || { echo "STOP: patch failed on $b. Nothing changed."; exit 1; }
done
for f in $F1 $F2 $F3; do b=$(basename $f); [ -f $B/$b ] || sudo cp -p $f $B/$b; done
for f in $F1 $F2 $F3; do b=$(basename $f); sudo cp $W/$b $f; sudo chown www-data:www-data $f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P239-DEPLOYED
