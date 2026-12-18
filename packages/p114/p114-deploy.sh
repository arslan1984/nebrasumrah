#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p114; B=$HOME/p114-bak; L=$A/client/custom/src/views/c-package/live9.js
mkdir -p $B
[ -f $B/live9.js ] || sudo cp -p $L $B/
sudo cp $S/live9.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P114-DEPLOYED
