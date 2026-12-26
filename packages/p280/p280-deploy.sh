#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p280; B=$HOME/p280-bak; W=$B/w
V=$A/client/custom/src/views
L=$V/c-package/live9.js; R=$V/c-package-booking/reserve7.js; C=$V/c-package-booking/confirm7.js; P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
for f in $L $R $C $P; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKTBA279" $L || { echo "STOP: run p279 first. Nothing changed."; exit 1; }
sudo grep -q "HKTBA280" $L && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $L > $W/live9.js; sudo cat $R > $W/reserve7.js; sudo cat $C > $W/confirm7.js; sudo cat $P > $W/Prepare.php
python3 $S/p280-patch.py live $W/live9.js || { echo "STOP: live9 patch failed. Nothing changed."; exit 1; }
python3 $S/p280-patch.py res $W/reserve7.js || { echo "STOP: reserve7 patch failed. Nothing changed."; exit 1; }
python3 $S/p280-patch.py confirm $W/confirm7.js || { echo "STOP: confirm7 patch failed. Nothing changed."; exit 1; }
python3 $S/p280-patch.py php $W/Prepare.php || { echo "STOP: Prepare.php patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
for f in live9.js:$L reserve7.js:$R confirm7.js:$C Prepare.php:$P; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/live9.js $L; sudo cp $W/reserve7.js $R; sudo cp $W/confirm7.js $C; sudo cp $W/Prepare.php $P
sudo chown www-data:www-data $L $R $C $P
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P280-DEPLOYED
