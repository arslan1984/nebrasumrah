#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p495; B=$HOME/p495-bak; W=$B/w
D=$A/custom/Espo/Custom/Classes/HotelKurki
FP=$A/custom/Espo/Custom/EntryPoints/PublicUv.php
sudo test -f $FP || { echo "STOP: $FP not found. Nothing changed."; exit 1; }
sudo grep -q "HKUS495" $FP && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo grep -q "HKQS485" $D/UvLink.php || { echo "STOP: p485 is not installed yet. Nothing changed."; exit 1; }
sudo grep -q "HKUT478" $A/client/custom/src/views/c-package-booking/receipt6.js || { echo "STOP: p478 is not installed yet. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $FP > $W/pu.php
python3 $S/p495-patch.py $W/pu.php || { echo "STOP: patch failed for PublicUv.php. Nothing changed."; exit 1; }
php -l $W/pu.php >/dev/null && php -l $S/UvPage.php >/dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/pu.bak ] || sudo cp -p $FP $B/pu.bak
sudo cp $W/pu.php $FP; sudo cp $S/UvPage.php $D/UvPage.php; sudo cp $S/uv-card.css $D/uv-card.css; sudo cp $S/uv-logo.txt $D/uv-logo.txt
sudo chown www-data:www-data $FP $D/UvPage.php $D/uv-card.css $D/uv-logo.txt
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P495-DEPLOYED
