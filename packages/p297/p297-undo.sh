#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p297-bak; C=$A/client/custom/src/views/c-package-booking/confirm7.js
[ -f $B/confirm7.js ] || { echo "STOP: no backup. Nothing changed."; exit 1; }
sudo cp $B/confirm7.js $C; sudo chown www-data:www-data $C
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P297-UNDONE
