#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p30-bak
cd $B && find . -type f -not -name backfilled | while read f; do sudo cp -p "$B/$f" "$A/$f"; done
sudo rm -f $A/custom/Espo/Custom/Api/HkSeen.php
sudo chown -R www-data:www-data $A/custom/Espo/Custom $A/client/custom/src
cd $A && sudo -u www-data php rebuild.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P30-UNDONE
