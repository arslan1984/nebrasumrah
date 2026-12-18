#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p52; B=$HOME/p52-bak
F=client/custom/src/views/c-rate-card/list.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B/$(dirname $F)"; [ -f "$B/$F" ] || sudo cp -p "$A/$F" "$B/$F"
sudo cp $S/load.php /tmp/p52-load.php; sudo chmod 644 /tmp/p52-load.php
BK=$A/data/p52-bak; sudo mkdir -p $BK; sudo chown www-data:www-data $BK
sudo -u www-data php /tmp/p52-load.php $A $BK
sudo sed -i "s/const ORDER = \['WEDAM', 'WHITE LION'/const ORDER = ['WEDAM', 'JADDA', 'WHITE LION'/" $A/$F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P52-DEPLOYED
