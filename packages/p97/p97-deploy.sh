#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p97; B=$HOME/p97-bak; D=$A/client/custom/src/views/dashlets/hotel-kurki-dashboard6.js
mkdir -p $B
[ -f $B/hotel-kurki-dashboard6.js ] || sudo cp -p $D $B/
sudo cp $S/hotel-kurki-dashboard6.js $D; sudo chown www-data:www-data $D
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P97-DEPLOYED
