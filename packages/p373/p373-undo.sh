#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p373-bak; F=$A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
[ -f $B/HotelVoucherPrint.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/HotelVoucherPrint.php $F; sudo chown www-data:www-data $F
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P373-UNDONE
