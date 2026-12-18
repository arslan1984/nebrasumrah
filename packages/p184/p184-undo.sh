#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p184-bak
V=$A/client/custom/src/views/c-package-booking
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp -p $B/review1.js $V/review1.js
sudo cp -p $B/c-package-booking2.js $A/client/custom/src/controllers/c-package-booking2.js
sudo cp -p $B/User.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/User.json
sudo rm -f $V/rights1.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P184-UNDONE
