#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p203-bak
[ -f $B/hk-login2.js ] || { echo "Nothing to undo."; exit 1; }
sudo cp -p $B/hk-login2.js $A/client/custom/src/hk-login2.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P203-UNDONE
