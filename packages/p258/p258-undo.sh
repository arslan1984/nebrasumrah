#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p258-bak
F=$A/custom/Espo/Custom/Classes/HotelKurki/Select/SubAdminScope.php
[ -f $B/SubAdminScope.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/SubAdminScope.php $F; sudo chown www-data:www-data $F
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P258-UNDONE
