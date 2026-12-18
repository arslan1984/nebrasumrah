#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p51; B=$HOME/p51-bak; CR=$A/custom/Espo/Custom/Resources; CJ=$A/client/custom/src
F=client/custom/src/views/c-rate-card/list.js
sudo test -f "$A/$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p "$B/$(dirname $F)"; [ -f "$B/$F" ] || sudo cp -p "$A/$F" "$B/$F"
[ -f "$B/tabList.json" ] || sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
sudo mkdir -p $CR/metadata/scopes $CR/metadata/clientDefs $CJ/controllers $CJ/views/exchange-rate
sudo cp $S/scope.json $CR/metadata/scopes/ExchangeRate.json
sudo cp $S/clientDefs.json $CR/metadata/clientDefs/ExchangeRate.json
sudo cp $S/controller.js $CJ/controllers/exchange-rate.js
sudo cp $S/index.js $CJ/views/exchange-rate/index.js
sudo APP=$A python3 $S/patch_p51.py
sudo chown -R www-data:www-data $CR/metadata $CJ/controllers $CJ/views
sudo cp $S/tab.php /tmp/exchange-tab.php; sudo chmod 644 /tmp/exchange-tab.php; sudo -u www-data php /tmp/exchange-tab.php $A
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P51-DEPLOYED
