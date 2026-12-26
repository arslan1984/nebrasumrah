#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p275; B=$HOME/p275-bak; W=$B/w
V=$A/client/custom/src/views; L=$V/c-package/live9.js; R=$V/c-package-booking/reserve7.js; C=$V/c-package-booking/confirm7.js
H=$A/custom/Espo/Custom/Hooks/CPackageBooking/TbaDoc.php
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
for f in $L $R $C $H $ED; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA274" $L || { echo "STOP: run p274 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA275" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $L > $W/live9.js; sudo cat $R > $W/reserve7.js; sudo cat $C > $W/confirm7.js; sudo cat $H > $W/TbaDoc.php; sudo cat $ED > $W/ed.json
python3 $S/p275-patch.py live $W/live9.js $S/snap.js.txt || { echo "STOP: live9 patch failed. Nothing changed."; exit 1; }
python3 $S/p275-patch.py reserve $W/reserve7.js || { echo "STOP: reserve7 patch failed. Nothing changed."; exit 1; }
python3 $S/p275-patch.py confirm $W/confirm7.js || { echo "STOP: confirm7 patch failed. Nothing changed."; exit 1; }
python3 $S/p275-patch.py php $W/TbaDoc.php || { echo "STOP: TbaDoc patch failed. Nothing changed."; exit 1; }
python3 $S/p275-patch.py ed $W/ed.json || { echo "STOP: entityDefs patch failed. Nothing changed."; exit 1; }
php -l $W/TbaDoc.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
python3 -c "import json;json.load(open('$W/ed.json'))" || { echo "STOP: entityDefs not valid. Nothing changed."; exit 1; }
for f in live9.js:$L reserve7.js:$R confirm7.js:$C TbaDoc.php:$H entityDefs.json:$ED; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/live9.js $L; sudo cp $W/reserve7.js $R; sudo cp $W/confirm7.js $C; sudo cp $W/TbaDoc.php $H; sudo cp $W/ed.json $ED
sudo mkdir -p $A/client/custom/lib; sudo cp $S/lib/html2canvas.min.js $S/lib/jspdf.umd.min.js $A/client/custom/lib/
sudo chown www-data:www-data $L $R $C $H $ED $A/client/custom/lib $A/client/custom/lib/html2canvas.min.js $A/client/custom/lib/jspdf.umd.min.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild && echo REBUILD-OK
sudo systemctl reload php8.3-fpm
echo P275-DEPLOYED
