#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p89-bak; CJ=$A/client/custom/src
sudo cp $B/index3.js $CJ/views/my-team/index3.js; sudo cp $B/HkPerm.php $A/custom/Espo/Custom/Controllers/HkPerm.php
sudo chown www-data:www-data $CJ/views/my-team/index3.js $A/custom/Espo/Custom/Controllers/HkPerm.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P89-UNDONE
