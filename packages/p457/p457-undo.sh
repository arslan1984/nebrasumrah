#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p457-bak; D=$A/client/custom/src/views/c-package-booking
for N in confirm7 book6; do
  [ -f $B/$N.bak ] || { echo "STOP: no backup of $N. Nothing changed."; exit 1; }
done
for N in confirm7 book6; do sudo cp $B/$N.bak $D/$N.js; sudo chown www-data:www-data $D/$N.js; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P457-UNDONE
