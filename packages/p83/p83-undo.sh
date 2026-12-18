#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p83-bak; CC=$A/custom/Espo/Custom/Controllers; CJ=$A/client/custom/src
sudo cp -p $B/AgentApply.php $CC/AgentApply.php; sudo cp -p $B/MyTeam.php $CC/MyTeam.php
sudo cp -p $B/hk-login2.js $CJ/hk-login2.js; sudo cp -p $B/detail.js $CJ/views/lead/detail.js; sudo cp -p $B/index.js $CJ/views/my-team/index.js
sudo cp -p $B/routes.json $A/custom/Espo/Custom/Resources/routes.json
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P83-UNDONE
