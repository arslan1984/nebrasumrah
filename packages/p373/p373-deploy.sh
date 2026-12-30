#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p373; B=$HOME/p373-bak; W=$B/w; F=$A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
sudo grep -q "HKTV373" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W; sudo cat $F > $W/HotelVoucherPrint.php
python3 $S/p373-patch.py $W/HotelVoucherPrint.php || { echo "STOP: patch failed (the voucher file differs from what was expected). Nothing changed."; exit 1; }
php -l $W/HotelVoucherPrint.php || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/HotelVoucherPrint.php ] || sudo cp -p $F $B/HotelVoucherPrint.php
sudo cp $W/HotelVoucherPrint.php $F; sudo chown www-data:www-data $F
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P373-DEPLOYED
