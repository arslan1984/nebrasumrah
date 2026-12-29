#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p339; B=$HOME/p339-bak; W=$B/w
C=$A/client/custom/src; V=$C/views/c-package-booking; L=$V/hklist1.js; R=$V/receipt6.js; K=$C/controllers/c-package-booking2.js
for f in $L $R $K; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKWB321" $R || { echo "STOP: p321 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKVU339" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/hklist1.js; sudo cat $R > $W/receipt6.js; sudo cat $K > $W/c-package-booking2.js
python3 $S/p339-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
python3 $S/p339-patch.py receipt $W/receipt6.js || { echo "STOP: receipt patch failed. Nothing changed."; exit 1; }
python3 $S/p339-patch.py ctl $W/c-package-booking2.js || { echo "STOP: controller patch failed. Nothing changed."; exit 1; }
[ -f $B/hklist1.js ] || sudo cp -p $L $B/hklist1.js; [ -f $B/receipt6.js ] || sudo cp -p $R $B/receipt6.js; [ -f $B/c-package-booking2.js ] || sudo cp -p $K $B/c-package-booking2.js
sudo cp $W/hklist1.js $L; sudo cp $W/receipt6.js $R; sudo cp $W/c-package-booking2.js $K; sudo chown www-data:www-data $L $R $K
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P339-DEPLOYED
