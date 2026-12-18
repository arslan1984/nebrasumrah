#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p116; B=$HOME/p116-bak; W=$A/client/custom/src/views/welcome/index.js
mkdir -p $B
[ -f $B/index.js ] || sudo cp -p $W $B/
sudo cp $S/index.js $W; sudo chown www-data:www-data $W
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P116-DEPLOYED
