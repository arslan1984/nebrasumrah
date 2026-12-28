#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p294; B=$HOME/p294-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
R=$V/reserve7.js; T1=$V/tba1.js; C=$V/confirm7.js
P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
for f in $R $T1 $C $P $ED; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA292" $P || { echo "STOP: run p292 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA294" $R && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $R > $W/reserve7.js; sudo cat $T1 > $W/tba1.js; sudo cat $C > $W/confirm7.js; sudo cat $P > $W/Prepare.php; sudo cat $ED > $W/ed.json
python3 $S/p294-patch.py reserve $W/reserve7.js || { echo "STOP: reserve7 patch failed. Nothing changed."; exit 1; }
python3 $S/p294-patch.py tba1 $W/tba1.js || { echo "STOP: tba1 patch failed. Nothing changed."; exit 1; }
python3 $S/p294-patch.py confirm $W/confirm7.js || { echo "STOP: confirm7 patch failed. Nothing changed."; exit 1; }
python3 $S/p294-patch.py php $W/Prepare.php || { echo "STOP: Prepare patch failed. Nothing changed."; exit 1; }
python3 $S/p294-patch.py ed $W/ed.json || { echo "STOP: entityDefs patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
python3 -c "import json;json.load(open('$W/ed.json'))" || { echo "STOP: entityDefs not valid. Nothing changed."; exit 1; }
for f in reserve7.js:$R tba1.js:$T1 confirm7.js:$C Prepare.php:$P ed.json:$ED; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/reserve7.js $R; sudo cp $W/tba1.js $T1; sudo cp $W/confirm7.js $C; sudo cp $W/Prepare.php $P; sudo cp $W/ed.json $ED
sudo chown www-data:www-data $R $T1 $C $P $ED
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P294-DEPLOYED
