#!/bin/bash
set -e
A=/var/www/espocrm
sudo cp -p ~/p20-HotelVoucherPrint.php.bak $A/custom/Espo/Custom/EntryPoints/HotelVoucherPrint.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P20-UNDONE
