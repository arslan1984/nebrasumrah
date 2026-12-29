#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p329-bak
P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
[ -f $B/Prepare.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/Prepare.php $P; sudo chown www-data:www-data $P
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P329-UNDONE
