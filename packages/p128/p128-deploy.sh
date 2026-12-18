#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p128; B=$HOME/p128-bak
J=$A/client/custom/src/hk-login2.js; L=$A/client/custom/src/views/c-package/live9.js; W=$A/client/custom/src/views/welcome/index.js
E=$A/custom/Espo/Custom/EntryPoints; K=$A/custom/Espo/Custom/Classes/HotelKurki/Umrah
if [ ! -f $B/hk-login2.js ]; then
  [ "$(sudo sha256sum $J | cut -d' ' -f1)" = "3d7433aad621517f88f604306bae03277b64ea35a120fc4223bf0629c6f1eda1" ] || [ "$(sudo sha256sum $J | cut -d' ' -f1)" = "814f0f9f61820ef5339e44661b52cd6190fb3459a3c8e066eadef1cdd4945bd8" ] || { echo "STOP: hk-login2.js on the server is not the version p128 was built on. Nothing changed."; exit 1; }
  [ "$(sudo sha256sum $K/CustomRates.php | cut -d' ' -f1)" = "7419eddc556b0dec03afa5591c62abf0d45586ef4f972bbbdd3549fb5deb63ff" ] || [ "$(sudo sha256sum $K/CustomRates.php | cut -d' ' -f1)" = "3c3554960c8e84a8f3fc1f1c99e7303cc3824c5602f1aa8a719d569e154ba7a9" ] || { echo "STOP: CustomRates.php on the server is not the version p128 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/hk-login2.js ] || sudo cp -p $J $B/
[ -f $B/live9.js ] || sudo cp -p $L $B/
[ -f $B/welcome-index.js ] || sudo cp -p $W $B/welcome-index.js
[ -f $B/CustomRates.php ] || sudo cp -p $K/CustomRates.php $B/
sudo php -l $S/CustomRates.php; sudo php -l $S/AgentCustom.php
sudo cp $S/hk-login2.js $J; sudo cp $S/live9.js $L; sudo cp $S/welcome-index.js $W
sudo cp $S/CustomRates.php $K/CustomRates.php; sudo cp $S/AgentCustom.php $E/AgentCustom.php
sudo chown www-data:www-data $J $L $W $K/CustomRates.php $E/AgentCustom.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo "--- website builder still works (expect JSON with hotels) ---"
curl -s "https://nebrasumrah.com/?entryPoint=publicCustom" | head -c 200; echo
echo "--- agent builder needs a sign-in (expect 401 or 403) ---"
curl -s -o /dev/null -w "%{http_code}\n" "https://crm.nebrasumrah.com/?entryPoint=agentCustom"
echo P128-DEPLOYED
