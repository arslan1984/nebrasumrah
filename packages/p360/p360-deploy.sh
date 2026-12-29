#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p360; B=$HOME/p360-bak; W=$B/w
C=$A/client/custom/src; V=$C/views/c-package-booking; LS=$V/hklist1.js; LK=$C/hk-grlock.js; PV=$C/hk-popview.js; CF=$V/confirm7.js; H=$A/custom/Espo/Custom/Hooks/CPackageBooking/GroupBatchCancel.php
for f in $LS $LK $PV $CF; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKIS358" $LS || { echo "STOP: p358 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKBK356" $LK || { echo "STOP: p356 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKPV352" $PV || { echo "STOP: p352 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKBF360" $LS && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $LS > $W/hklist1.js; sudo cat $LK > $W/hk-grlock.js; sudo cat $PV > $W/hk-popview.js; sudo cat $CF > $W/confirm7.js
python3 $S/p360-patch.py list $W/hklist1.js || { echo "STOP: list patch failed. Nothing changed."; exit 1; }
python3 $S/p360-patch.py lock $W/hk-grlock.js || { echo "STOP: hotels patch failed. Nothing changed."; exit 1; }
python3 $S/p360-patch.py popview $W/hk-popview.js || { echo "STOP: pop-up patch failed. Nothing changed."; exit 1; }
python3 $S/p360-patch.py confirm $W/confirm7.js || { echo "STOP: confirm patch failed. Nothing changed."; exit 1; }
php -l $S/GroupBatchCancel.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
for f in hklist1.js:$LS hk-grlock.js:$LK hk-popview.js:$PV confirm7.js:$CF; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo cp $W/hklist1.js $LS; sudo cp $W/hk-grlock.js $LK; sudo cp $W/hk-popview.js $PV; sudo cp $W/confirm7.js $CF; sudo cp $S/GroupBatchCancel.php $H
sudo chown www-data:www-data $LS $LK $PV $CF $H
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P360-DEPLOYED
