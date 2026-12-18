#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p56-bak
sudo cp -p "$B/list.js" "$A/client/custom/src/views/c-rate-card/list.js"
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo systemctl reload php8.3-fpm
echo P56-UNDONE
