#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p21; B=$HOME/p21-bak; C=$A/client/custom/src; D=$A/custom/Espo/Custom/Classes/HotelKurki/Accounting
for f in $C/hk-agentfix.js $D/Quote.php $D/RateBook.php; do sudo test -f "$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
mkdir -p $B
[ -f $B/hk-agentfix.js ] || sudo cp -p $C/hk-agentfix.js $B/hk-agentfix.js
[ -f $B/Quote.php ] || sudo cp -p $D/Quote.php $B/Quote.php
[ -f $B/RateBook.php ] || sudo cp -p $D/RateBook.php $B/RateBook.php
sudo APP=$A python3 $S/patch_p21.py
sudo php -l $D/Quote.php
sudo php -l $D/RateBook.php
sudo cp $S/src/hk-agentfix.js $C/hk-agentfix.js
sudo chown www-data:www-data $D/Quote.php $D/RateBook.php $C/hk-agentfix.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P21-DEPLOYED
