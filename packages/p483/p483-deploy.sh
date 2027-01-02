#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p483; B=$HOME/p483-bak; W=$B/w
F1=$A/client/custom/src/views/c-package-booking/hklist1.js
F2=$A/client/custom/src/hk-agentfix.js
sudo test -f $F1 && sudo test -f $F2 || { echo "STOP: file not found. Nothing changed."; exit 1; }
sudo grep -q "HKDP483" $F1 && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKNB482" $F1 || { echo "STOP: p482 is not installed yet. Nothing changed."; exit 1; }
sudo test -f $A/client/custom/lib/html2canvas.min.js && sudo test -f $A/client/custom/lib/jspdf.umd.min.js || { echo "STOP: PDF libraries missing. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $F1 > $W/hl.js; sudo cat $F2 > $W/af.js
python3 $S/p483-patch.py list $W/hl.js || { echo "STOP: patch failed for hklist1.js. Nothing changed."; exit 1; }
python3 $S/p483-patch.py agentfix $W/af.js || { echo "STOP: patch failed for hk-agentfix.js. Nothing changed."; exit 1; }
[ -f $B/hl.bak ] || sudo cp -p $F1 $B/hl.bak
[ -f $B/af.bak ] || sudo cp -p $F2 $B/af.bak
sudo cp $W/hl.js $F1; sudo cp $W/af.js $F2
sudo chown www-data:www-data $F1 $F2
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P483-DEPLOYED
