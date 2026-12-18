#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p185-bak
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P185-UNDONE
