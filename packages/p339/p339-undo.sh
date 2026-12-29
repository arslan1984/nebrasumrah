#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p339-bak; C=$A/client/custom/src; V=$C/views/c-package-booking
[ -f $B/receipt6.js ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/hklist1.js $V/hklist1.js; sudo cp $B/receipt6.js $V/receipt6.js; sudo cp $B/c-package-booking2.js $C/controllers/c-package-booking2.js
sudo chown www-data:www-data $V/hklist1.js $V/receipt6.js $C/controllers/c-package-booking2.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P339-UNDONE
