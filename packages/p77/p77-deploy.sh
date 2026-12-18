#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p77; B=$HOME/p77-bak; C=$A/custom/Espo/Custom/Controllers/UmrahPlan.php; V=$A/client/custom/src/views/c-package/umrah6.js
mkdir -p $B
for f in $C $V; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
sudo php -l $S/UmrahPlan.php >/dev/null
sudo cp $S/UmrahPlan.php $C; sudo cp $S/umrah6.js $V; sudo chown www-data:www-data $C $V
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P77-DEPLOYED
