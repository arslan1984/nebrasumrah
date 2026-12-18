#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p31-bak
cd $B && find . -type f -not -name no-lead-json | while read f; do sudo cp -p "$B/$f" "$A/$f"; done
[ -f $B/no-lead-json ] && sudo rm -f $A/custom/Espo/Custom/Resources/metadata/entityDefs/Lead.json
sudo chown -R www-data:www-data $A/custom/Espo/Custom $A/client/custom/src
cd $A && sudo -u www-data php rebuild.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P31-UNDONE
