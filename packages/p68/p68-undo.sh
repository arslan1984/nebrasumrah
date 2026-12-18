#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p68; B=$HOME/p68-bak; CR=$A/custom/Espo/Custom/Resources; CJ=$A/client/custom/src
sudo cp $S/tab.php /tmp/pkg-tab.php; sudo chmod 644 /tmp/pkg-tab.php; sudo -u www-data php /tmp/pkg-tab.php $A remove
sudo cp -p $B/routes.json $CR/routes.json; sudo cp -p $B/MyTeam.php $A/custom/Espo/Custom/Controllers/MyTeam.php; sudo cp -p $B/hk-ask.js $CJ/hk-ask.js
sudo rm -f $A/custom/Espo/Custom/Api/HkPkgReport.php $CR/metadata/scopes/PkgReport.json $CR/metadata/clientDefs/PkgReport.json $CJ/controllers/pkg-report.js $CJ/views/pkg-report/index.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild && sudo systemctl reload php8.3-fpm
echo P68-UNDONE
