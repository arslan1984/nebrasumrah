#!/bin/bash
set -e
A=/var/www/espocrm
sudo cp -p $HOME/p28-bak/index3.js $A/client/custom/src/views/my-team/index3.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P28-UNDONE
