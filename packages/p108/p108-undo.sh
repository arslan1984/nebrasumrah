#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p108-bak; W=$A/client/custom/src/views/welcome/index.js; L=$A/client/custom/src/views/c-package/live9.js; R=$A/client/custom/res/home
sudo cp $B/index.js $W; sudo chown www-data:www-data $W
sudo cp $B/live9.js $L; sudo chown www-data:www-data $L
for f in umrah-packages.mp4 umrah-custom.mp4 umrah-air.mp4; do [ -f $B/$f ] && { sudo cp $B/$f $R/$f; sudo chown www-data:www-data $R/$f; }; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P108-UNDONE
