#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p62; B=$HOME/p62-bak
R=custom/Espo/Custom/Resources/routes.json; C=custom/Espo/Custom/Resources/metadata/app/client.json
sudo test -f "$A/$R" || { echo "MISSING routes.json - nothing changed"; exit 1; }
mkdir -p "$B"; [ -f "$B/routes.json" ] || sudo cp -p "$A/$R" "$B/routes.json"; [ -f "$B/client.json" ] || sudo cp -p "$A/$C" "$B/client.json"
sudo cp $S/php/HkAlert.php $A/custom/Espo/Custom/Api/HkAlert.php
sudo cp $S/hk-alert.js $A/client/custom/src/hk-alert.js
sudo APP=$A python3 $S/patch_p62.py
[ -f $A/data/hk-alerts.json ] || echo '[]' | sudo tee $A/data/hk-alerts.json >/dev/null
sudo chown www-data:www-data $A/custom/Espo/Custom/Api/HkAlert.php $A/client/custom/src/hk-alert.js $A/data/hk-alerts.json "$A/$R" "$A/$C"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P62-DEPLOYED
