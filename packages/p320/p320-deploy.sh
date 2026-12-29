#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p320; B=$HOME/p320-bak; W=$B/w
C=$A/client/custom/src; BD=$C/hk-badge.js; AK=$C/hk-ask.js; P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
for f in $BD $AK $P; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKGS319" $P || { echo "STOP: p319 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKNV320" $BD && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $BD > $W/hk-badge.js; sudo cat $AK > $W/hk-ask.js; sudo cat $P > $W/Prepare.php
python3 $S/p320-patch.py nav $W/hk-badge.js || { echo "STOP: menu patch failed. Nothing changed."; exit 1; }
python3 $S/p320-patch.py ask $W/hk-ask.js || { echo "STOP: help patch failed. Nothing changed."; exit 1; }
python3 $S/p320-patch.py prep $W/Prepare.php || { echo "STOP: server patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
[ -f $B/hk-badge.js ] || sudo cp -p $BD $B/hk-badge.js; [ -f $B/hk-ask.js ] || sudo cp -p $AK $B/hk-ask.js; [ -f $B/Prepare.php ] || sudo cp -p $P $B/Prepare.php
sudo cp $W/hk-badge.js $BD; sudo cp $W/hk-ask.js $AK; sudo cp $W/Prepare.php $P; sudo chown www-data:www-data $BD $AK $P
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P320-DEPLOYED
