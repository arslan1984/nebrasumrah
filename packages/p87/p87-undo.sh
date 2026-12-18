#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p87-bak; CJ=$A/client/custom/src
sudo cp -p $B/index3.js $CJ/views/my-team/index3.js; sudo cp -p $B/hk-login2.js $CJ/hk-login2.js; sudo cp -p $B/AgentApply.php $A/custom/Espo/Custom/Controllers/AgentApply.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P87-UNDONE
