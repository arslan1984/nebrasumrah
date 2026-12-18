#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p90; B=$HOME/p90-bak; CJ=$A/client/custom/src; HP=$A/custom/Espo/Custom/Controllers/HkPerm.php
mkdir -p $B
for f in $CJ/views/my-team/index3.js $HP; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
sudo php -l $S/HkPerm.php >/dev/null
sudo cp $S/index3.js $CJ/views/my-team/index3.js; sudo cp $S/HkPerm.php $HP
sudo chown www-data:www-data $CJ/views/my-team/index3.js $HP
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P90-DEPLOYED
