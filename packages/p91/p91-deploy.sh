#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p91; B=$HOME/p91-bak; P=$A/client/custom/pwa
mkdir -p $B
for f in app.js sw.js index.html; do [ -f $B/$f ] || sudo cp -p $P/$f $B/; done
for f in app.js sw.js index.html; do sudo cp $S/$f $P/$f; sudo chown www-data:www-data $P/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P91-DEPLOYED
