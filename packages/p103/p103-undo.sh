#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p103-bak; V=$A/client/custom/src/views/welcome/index.js; R=$A/client/custom/res/home
sudo cp $B/index.js $V; sudo chown www-data:www-data $V
sudo rm -f $R/umrah-packages.mp4 $R/umrah-custom.mp4 $R/umrah-custom.jpg $R/umrah-air.mp4 $R/logo-kaaba.png $R/logo-dome.png
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P103-UNDONE
