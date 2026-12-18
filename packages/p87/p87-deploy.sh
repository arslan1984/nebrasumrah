#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p87; B=$HOME/p87-bak; CJ=$A/client/custom/src; AP=$A/custom/Espo/Custom/Controllers/AgentApply.php
mkdir -p $B
for f in $CJ/views/my-team/index3.js $CJ/hk-login2.js $AP; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
sudo php -l $S/AgentApply.php >/dev/null
sudo cp $S/index3.js $CJ/views/my-team/index3.js; sudo cp $S/hk-login2.js $CJ/hk-login2.js; sudo cp $S/AgentApply.php $AP
sudo chown www-data:www-data $CJ/views/my-team/index3.js $CJ/hk-login2.js $AP
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P87-DEPLOYED
