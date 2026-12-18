#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p26; B=$HOME/p26-bak; C=$A/custom/Espo/Custom
FILES="custom/Espo/Custom/Hooks/CHotelVoucher/Portal.php custom/Espo/Custom/Resources/metadata/entityDefs/CTravelAgent.json custom/Espo/Custom/Resources/layouts/CTravelAgent/detail.json custom/Espo/Custom/Resources/i18n/en_US/CTravelAgent.json client/custom/src/hk-agentfix.js"
for f in $FILES; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
for f in $FILES; do mkdir -p "$B/$(dirname $f)"; [ -f "$B/$f" ] || sudo cp -p "$A/$f" "$B/$f"; done
sudo APP=$A python3 $S/patch_p26.py
sudo php -l $C/Hooks/CHotelVoucher/Portal.php
sudo chown -R www-data:www-data $C $A/client/custom/src/hk-agentfix.js
cd $A && sudo -u www-data php rebuild.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P26-DEPLOYED
