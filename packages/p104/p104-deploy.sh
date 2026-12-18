#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p104; B=$HOME/p104-bak; V=$A/client/custom/src/views/welcome/index.js; R=$A/client/custom/res/home
mkdir -p $B
[ -f $B/index.js ] || sudo cp -p $V $B/
sudo cp $S/index.js $V; sudo chown www-data:www-data $V
for f in umrah-packages.mp4 umrah-custom.mp4 umrah-custom.jpg umrah-air.mp4 logo-kaaba.png logo-dome.png; do sudo cp $S/$f $R/$f; sudo chown www-data:www-data $R/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P104-DEPLOYED
