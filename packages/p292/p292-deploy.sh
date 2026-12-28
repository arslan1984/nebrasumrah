#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p292; B=$HOME/p292-bak; W=$B/w
V=$A/client/custom/src/views
L=$V/c-package/live9.js; R=$V/c-package-booking/reserve7.js; C=$V/c-package-booking/confirm7.js; T1=$V/c-package-booking/tba1.js
P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
K=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
for f in $L $R $C $T1 $P $K $ED; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA288" $L || { echo "STOP: run p288 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA271" $P || { echo "STOP: TBA groups are not installed. Nothing changed."; exit 1; }
sudo grep -q "HKTBA292" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $L > $W/live9.js; sudo cat $R > $W/reserve7.js; sudo cat $C > $W/confirm7.js; sudo cat $T1 > $W/tba1.js
sudo cat $P > $W/Prepare.php; sudo cat $K > $W/Ctrl.php; sudo cat $ED > $W/ed.json
python3 $S/p292-patch.py live $W/live9.js || { echo "STOP: live9 patch failed. Nothing changed."; exit 1; }
python3 $S/p292-patch.py reserve $W/reserve7.js || { echo "STOP: reserve7 patch failed. Nothing changed."; exit 1; }
python3 $S/p292-patch.py confirm $W/confirm7.js || { echo "STOP: confirm7 patch failed. Nothing changed."; exit 1; }
python3 $S/p292-patch.py tba1 $W/tba1.js || { echo "STOP: tba1 patch failed. Nothing changed."; exit 1; }
python3 $S/p292-patch.py php $W/Prepare.php || { echo "STOP: Prepare patch failed. Nothing changed."; exit 1; }
python3 $S/p292-patch.py ctrl $W/Ctrl.php || { echo "STOP: controller patch failed. Nothing changed."; exit 1; }
python3 $S/p292-patch.py ed $W/ed.json || { echo "STOP: entityDefs patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null && php -l $W/Ctrl.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
python3 -c "import json;json.load(open('$W/ed.json'))" || { echo "STOP: entityDefs not valid. Nothing changed."; exit 1; }
for f in live9.js:$L reserve7.js:$R confirm7.js:$C tba1.js:$T1 Prepare.php:$P Ctrl.php:$K ed.json:$ED; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/live9.js $L; sudo cp $W/reserve7.js $R; sudo cp $W/confirm7.js $C; sudo cp $W/tba1.js $T1
sudo cp $W/Prepare.php $P; sudo cp $W/Ctrl.php $K; sudo cp $W/ed.json $ED
sudo chown www-data:www-data $L $R $C $T1 $P $K $ED
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P292-DEPLOYED
