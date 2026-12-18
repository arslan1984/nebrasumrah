#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p83; B=$HOME/p83-bak
CC=$A/custom/Espo/Custom/Controllers; CJ=$A/client/custom/src
mkdir -p $B
for f in $CC/AgentApply.php $CC/MyTeam.php $CJ/hk-login2.js $CJ/views/lead/detail.js $CJ/views/my-team/index.js $A/custom/Espo/Custom/Resources/routes.json; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
sudo php -l $S/AgentApply.php >/dev/null; sudo php -l $S/MyTeam.php >/dev/null
sudo cp $S/AgentApply.php $CC/AgentApply.php; sudo cp $S/MyTeam.php $CC/MyTeam.php
sudo cp $S/hk-login2.js $CJ/hk-login2.js; sudo cp $S/lead-detail.js $CJ/views/lead/detail.js; sudo cp $S/index.js $CJ/views/my-team/index.js
sudo APP=$A python3 $S/patch_p83.py
sudo chown www-data:www-data $CC/AgentApply.php $CC/MyTeam.php $CJ/hk-login2.js $CJ/views/lead/detail.js $CJ/views/my-team/index.js $A/custom/Espo/Custom/Resources/routes.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P83-DEPLOYED
