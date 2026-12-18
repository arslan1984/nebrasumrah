#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p82-bak
sudo cp -p $B/MyTeam.php $A/custom/Espo/Custom/Controllers/MyTeam.php
sudo cp -p $B/index.js $A/client/custom/src/views/my-team/index.js
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P82-UNDONE
