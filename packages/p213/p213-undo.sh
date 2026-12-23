#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p213; B=$HOME/p213-bak
V=$A/client/custom/src/views/c-package-booking
[ -d $B ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/Controller.php $A/custom/Espo/Custom/Controllers/CPackageBooking.php
sudo cp $B/review1.js $V/review1.js
sudo cp $B/c-package-booking2.js $A/client/custom/src/controllers/c-package-booking2.js
sudo cp $B/entityDefs.json $A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo rm -f $V/queue1.js $V/dept1.js
sudo cp $S/tab.php /tmp/pkg-tab213.php; sudo chmod 644 /tmp/pkg-tab213.php; sudo -u www-data php /tmp/pkg-tab213.php $A undo
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P213-UNDONE
