#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p220-bak
[ -f $B/AgentApply.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/AgentApply.php $A/custom/Espo/Custom/Controllers/AgentApply.php
sudo cp $B/MyTeam.php $A/custom/Espo/Custom/Controllers/MyTeam.php
sudo cp $B/index3.js $A/client/custom/src/views/my-team/index3.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P220-UNDONE
