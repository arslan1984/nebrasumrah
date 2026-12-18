#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p75-bak
sudo cp -p $B/ApiSync.php $A/custom/Espo/Custom/Classes/HotelKurki/Umrah/ApiSync.php
sudo cp -p $B/UmrahPlan.php $A/custom/Espo/Custom/Controllers/UmrahPlan.php
sudo cp -p $B/umrah6.js $A/client/custom/src/views/c-package/umrah6.js
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P75-UNDONE
