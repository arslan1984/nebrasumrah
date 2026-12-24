#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p258; B=$HOME/p258-bak; W=$B/w
F=$A/custom/Espo/Custom/Classes/HotelKurki/Select/SubAdminScope.php
mkdir -p $W
sudo grep -q "HKSCP258" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $F > $W/SubAdminScope.php
python3 $S/p258-patch.py $W/SubAdminScope.php || { echo "STOP: patch failed. Nothing changed."; exit 1; }
php -l $W/SubAdminScope.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
[ -f $B/SubAdminScope.php ] || sudo cp -p $F $B/SubAdminScope.php
sudo cp $W/SubAdminScope.php $F; sudo chown www-data:www-data $F
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P258-DEPLOYED
