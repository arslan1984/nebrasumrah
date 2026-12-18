#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p75; B=$HOME/p75-bak; N=$A/custom/Espo/Custom/Classes/HotelKurki/Umrah/ApiSync.php; C=$A/custom/Espo/Custom/Controllers/UmrahPlan.php; V=$A/client/custom/src/views/c-package/umrah6.js
mkdir -p $B
for f in $N $C $V; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
for f in ApiSync.php UmrahPlan.php; do sudo php -l $S/$f >/dev/null; done
sudo cp $S/ApiSync.php $N; sudo cp $S/UmrahPlan.php $C; sudo cp $S/umrah6.js $V
sudo chown www-data:www-data $N $C $V
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P75-DEPLOYED
