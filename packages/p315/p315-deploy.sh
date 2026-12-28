#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p315; B=$HOME/p315-bak; W=$B/w
V=$A/client/custom/src/views; L=$V/c-package/live9.js; RS=$V/c-package-booking/reserve7.js; CF=$V/c-package-booking/confirm7.js; LS=$V/c-package-booking/hklist1.js
P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php; G=$A/custom/Espo/Custom/Hooks/CPackageBooking/GroupBatch.php
for f in $L $RS $CF $LS $P; do sudo test -f $f || { echo "STOP: $f not found (install the earlier packages first). Nothing changed."; exit 1; }; done
sudo grep -q "HKGR314" $A/client/custom/src/hk-badge.js || { echo "STOP: p314 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGN311" $RS || { echo "STOP: p311 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGR309" $L || { echo "STOP: p309 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGS315" $P && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $L > $W/live9.js; sudo cat $RS > $W/reserve7.js; sudo cat $CF > $W/confirm7.js; sudo cat $P > $W/Prepare.php
python3 $S/p315-patch.py live $W/live9.js || { echo "STOP: packages page patch failed. Nothing changed."; exit 1; }
python3 $S/p315-patch.py reserve $W/reserve7.js || { echo "STOP: hold screen patch failed. Nothing changed."; exit 1; }
python3 $S/p315-patch.py confirm $W/confirm7.js || { echo "STOP: reservation page patch failed. Nothing changed."; exit 1; }
python3 $S/p315-patch.py prep $W/Prepare.php || { echo "STOP: server patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null && php -l $S/GroupBatch.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
for f in live9.js:$L reserve7.js:$RS confirm7.js:$CF hklist1.js:$LS Prepare.php:$P; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/live9.js $L; sudo cp $W/reserve7.js $RS; sudo cp $W/confirm7.js $CF; sudo cp $S/hklist1.js $LS; sudo cp $W/Prepare.php $P; sudo cp $S/GroupBatch.php $G
sudo chown www-data:www-data $L $RS $CF $LS $P $G
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P315-DEPLOYED
