#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p69; B=$HOME/p69-bak; CJ=$A/client/custom/src; P=custom/Espo/Custom/Api/HkAlert.php
for f in $P client/custom/src/hk-alert.js; do sudo test -f "$A/$f" || { echo "MISSING $f - install p62/p63 first, nothing changed"; exit 1; }; done
mkdir -p "$B"; [ -f "$B/HkAlert.php" ] || sudo cp -p "$A/$P" "$B/HkAlert.php"; [ -f "$B/hk-alert.js" ] || sudo cp -p $CJ/hk-alert.js "$B/hk-alert.js"
sudo cp $S/HkAlert.php $A/$P; sudo cp $S/PublicAlert.php $A/custom/Espo/Custom/EntryPoints/PublicAlert.php; sudo chown www-data:www-data $A/custom/Espo/Custom/EntryPoints/PublicAlert.php; sudo cp $S/hk-alert.js $CJ/hk-alert.js
sudo chown www-data:www-data $A/$P $CJ/hk-alert.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo '--- check: public alert address answers'
curl -s -k 'https://localhost/?entryPoint=publicAlert' -H 'Host: nebrasumrah.com' | head -c 300; echo
echo P69-DEPLOYED
