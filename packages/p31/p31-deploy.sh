#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p31; B=$HOME/p31-bak; C=$A/custom/Espo/Custom
FILES="custom/Espo/Custom/Resources/routes.json custom/Espo/Custom/Controllers/MyTeam.php client/custom/src/hk-badge.js custom/Espo/Custom/Api/HkSeen.php"
for f in $FILES; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
for f in $FILES; do mkdir -p "$B/$(dirname $f)"; [ -f "$B/$f" ] || sudo cp -p "$A/$f" "$B/$f"; done
[ -f $C/Resources/metadata/entityDefs/Lead.json ] && { mkdir -p $B/custom/Espo/Custom/Resources/metadata/entityDefs; [ -f $B/custom/Espo/Custom/Resources/metadata/entityDefs/Lead.json ] || sudo cp -p $C/Resources/metadata/entityDefs/Lead.json $B/custom/Espo/Custom/Resources/metadata/entityDefs/Lead.json; } || touch $B/no-lead-json
sudo cp $S/php/HkSeen.php $C/Api/HkSeen.php
sudo php -l $C/Api/HkSeen.php
sudo APP=$A python3 $S/patch_p31.py
sudo php -l $C/Controllers/MyTeam.php
sudo chown -R www-data:www-data $C $A/client/custom/src
cd $A && sudo -u www-data php rebuild.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P31-DEPLOYED
