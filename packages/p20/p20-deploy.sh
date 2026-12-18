#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p20; F=$A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
sudo test -f $F || { echo "MISSING $F - nothing changed"; exit 1; }
[ -f ~/p20-HotelVoucherPrint.php.bak ] || sudo cp -p $F ~/p20-HotelVoucherPrint.php.bak
sudo FILE=$F python3 $S/patch_p20.py
sudo php -l $F
sudo chown www-data:www-data $F
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P20-DEPLOYED
