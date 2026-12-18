#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p133-bak; L=$A/client/custom/src/views/c-package-booking/book6.js
[ -f $B/book6.js ] || { echo "Nothing to undo."; exit 1; }
sudo cp $B/book6.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P133-UNDONE
