#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p80; B=$HOME/p80-bak
AI=$A/custom/Espo/Custom/Controllers/AiAssistant.php; PR=$A/custom/Espo/Custom/EntryPoints/PackageReport.php; K=$A/client/custom/src/hk-ask.js
mkdir -p $B
for f in $AI $PR $K; do [ -f $f ] && { [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; }; done
sudo php -l $S/AiAssistant.php >/dev/null; sudo php -l $S/PackageReport.php >/dev/null
sudo mkdir -p $A/custom/Espo/Custom/EntryPoints
sudo cp $S/AiAssistant.php $AI; sudo cp $S/PackageReport.php $PR; sudo cp $S/hk-ask.js $K
sudo chown www-data:www-data $AI $PR $K
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P80-DEPLOYED
