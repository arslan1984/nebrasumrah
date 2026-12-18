#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p63; B=$HOME/p63-bak; CR=$A/custom/Espo/Custom/Resources; CJ=$A/client/custom/src
sudo test -f "$A/client/custom/src/hk-alert.js" || { echo "p62 not installed - nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/hk-alert.js" ] || sudo cp -p $CJ/hk-alert.js "$B/hk-alert.js"
[ -f "$B/tabList.json" ] || sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
sudo mkdir -p $CR/metadata/scopes $CR/metadata/clientDefs $CJ/controllers $CJ/views/alert-bar
sudo cp $S/hk-alert.js $CJ/hk-alert.js
sudo cp $S/scope.json $CR/metadata/scopes/AlertBar.json
sudo cp $S/clientDefs.json $CR/metadata/clientDefs/AlertBar.json
sudo cp $S/controller.js $CJ/controllers/alert-bar.js
sudo cp $S/index.js $CJ/views/alert-bar/index.js
sudo chown -R www-data:www-data $CR/metadata $CJ/controllers $CJ/views $CJ/hk-alert.js
sudo cp $S/tab.php /tmp/alert-tab.php; sudo chmod 644 /tmp/alert-tab.php; sudo -u www-data php /tmp/alert-tab.php $A
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P63-DEPLOYED
