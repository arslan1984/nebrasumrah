#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p109; B=$HOME/p109-bak; W=$A/client/custom/src/views/welcome/index.js; L=$A/client/custom/src/views/c-package/live9.js; R=$A/client/custom/res/home
mkdir -p $B
[ -f $B/index.js ] || sudo cp -p $W $B/
[ -f $B/live9.js ] || sudo cp -p $L $B/
for f in umrah-packages.mp4 umrah-custom.mp4 umrah-air.mp4; do [ -f $B/$f ] || { [ -f $R/$f ] && sudo cp -p $R/$f $B/; }; done
sudo cp $S/index.js $W; sudo chown www-data:www-data $W
sudo cp $S/live9.js $L; sudo chown www-data:www-data $L
for f in umrah-packages.mp4 umrah-custom.mp4 umrah-air.mp4 umrah-custom.jpg umrah-packages.jpg umrah-air.jpg logo-kaaba.png logo-dome.png; do sudo cp $S/$f $R/$f; sudo chown www-data:www-data $R/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P109-DEPLOYED
