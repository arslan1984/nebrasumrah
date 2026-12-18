#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p63; B=$HOME/p63-bak; CR=$A/custom/Espo/Custom/Resources; CJ=$A/client/custom/src
sudo cp $S/tab.php /tmp/alert-tab.php; sudo chmod 644 /tmp/alert-tab.php; sudo -u www-data php /tmp/alert-tab.php $A remove
sudo cp -p $B/hk-alert.js $CJ/hk-alert.js
sudo rm -f $CR/metadata/scopes/AlertBar.json $CR/metadata/clientDefs/AlertBar.json $CJ/controllers/alert-bar.js $CJ/views/alert-bar/index.js
sudo chown -R www-data:www-data $CJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild && sudo systemctl reload php8.3-fpm
echo P63-UNDONE
