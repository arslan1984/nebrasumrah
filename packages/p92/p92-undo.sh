#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p92-bak; P=$A/client/custom/pwa
for f in app.js sw.js index.html; do sudo cp $B/$f $P/$f; sudo chown www-data:www-data $P/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P92-UNDONE
