#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p319; B=$HOME/p319-bak; W=$B/w
P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sudo test -f $P || { echo "STOP: $P not found. Nothing changed."; exit 1; }
sudo grep -q "HKGS315" $P || { echo "STOP: p315 is not installed. Nothing changed."; exit 1; }
sudo grep -q "HKGS319" $P && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $P > $W/Prepare.php
python3 $S/p319-patch.py $W/Prepare.php || { echo "STOP: server patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
[ -f $B/Prepare.php ] || sudo cp -p $P $B/Prepare.php
sudo cp $W/Prepare.php $P; sudo chown www-data:www-data $P
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P319-DEPLOYED
