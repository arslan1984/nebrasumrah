#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p485; B=$HOME/p485-bak; W=$B/w
FU=$A/custom/Espo/Custom/Classes/HotelKurki/UvLink.php
FP=$A/custom/Espo/Custom/EntryPoints/PublicUv.php
FV=$A/custom/Espo/Custom/EntryPoints/V.php
FQ=$A/client/custom/src/hk-qr.js
FR=$A/client/custom/src/views/c-package-booking/receipt6.js
for F in $FU $FP $FQ $FR; do sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKQS485" $FR && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKFC481" $FR || { echo "STOP: p481 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKUD476" $FU || { echo "STOP: p476 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $FU > $W/uv.php; sudo cat $FP > $W/pu.php; sudo cat $FQ > $W/qr.js; sudo cat $FR > $W/r6.js
python3 $S/p485-patch.py uvlink $W/uv.php || { echo "STOP: patch failed for UvLink.php. Nothing changed."; exit 1; }
python3 $S/p485-patch.py public $W/pu.php || { echo "STOP: patch failed for PublicUv.php. Nothing changed."; exit 1; }
python3 $S/p485-patch.py qr $W/qr.js || { echo "STOP: patch failed for hk-qr.js. Nothing changed."; exit 1; }
python3 $S/p485-patch.py receipt $W/r6.js || { echo "STOP: patch failed for receipt6.js. Nothing changed."; exit 1; }
php -l $W/uv.php >/dev/null && php -l $W/pu.php >/dev/null && php -l $S/V.php >/dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/uv.bak ] || sudo cp -p $FU $B/uv.bak
[ -f $B/pu.bak ] || sudo cp -p $FP $B/pu.bak
[ -f $B/qr.bak ] || sudo cp -p $FQ $B/qr.bak
[ -f $B/r6.bak ] || sudo cp -p $FR $B/r6.bak
sudo cp $W/uv.php $FU; sudo cp $W/pu.php $FP; sudo cp $S/V.php $FV; sudo cp $W/qr.js $FQ; sudo cp $W/r6.js $FR
sudo chown www-data:www-data $FU $FP $FV $FQ $FR
sudo -u www-data mkdir -p $A/data/hk-uv-codes
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P485-DEPLOYED
