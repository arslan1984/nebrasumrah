#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p80-bak
sudo cp -p $B/AiAssistant.php $A/custom/Espo/Custom/Controllers/AiAssistant.php
sudo cp -p $B/hk-ask.js $A/client/custom/src/hk-ask.js
[ -f $B/PackageReport.php ] && sudo cp -p $B/PackageReport.php $A/custom/Espo/Custom/EntryPoints/PackageReport.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P80-UNDONE
