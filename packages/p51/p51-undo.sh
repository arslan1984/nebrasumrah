#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p51; B=$HOME/p51-bak; CR=$A/custom/Espo/Custom/Resources; CJ=$A/client/custom/src
sudo cp $S/tab.php /tmp/exchange-tab.php; sudo chmod 644 /tmp/exchange-tab.php; sudo -u www-data php /tmp/exchange-tab.php $A remove
sudo cp -p $B/client/custom/src/views/c-rate-card/list.js $CJ/views/c-rate-card/list.js
sudo rm -f $CR/metadata/scopes/ExchangeRate.json $CR/metadata/clientDefs/ExchangeRate.json $CJ/controllers/exchange-rate.js $CJ/views/exchange-rate/index.js
sudo chown -R www-data:www-data $CJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P51-UNDONE
