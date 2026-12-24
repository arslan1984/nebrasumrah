#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p257; B=$HOME/p257-bak; W=$B/w
C=$A/client/custom/src
mkdir -p $W/views/dashlets $B/views/dashlets
sudo grep -q "HKBDG257" $C/hk-badge.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $C/hk-badge.js > $W/hk-badge.js
sudo cat $C/views/dashlets/sub-admin-dashboard.js > $W/views/dashlets/sub-admin-dashboard.js
python3 $S/p257-patch.py badge $W/hk-badge.js || { echo "STOP: badge patch failed. Nothing changed."; exit 1; }
python3 $S/p257-patch.py sad $W/views/dashlets/sub-admin-dashboard.js || { echo "STOP: dashboard patch failed. Nothing changed."; exit 1; }
[ -f $B/hk-badge.js ] || sudo cp -p $C/hk-badge.js $B/hk-badge.js
[ -f $B/views/dashlets/sub-admin-dashboard.js ] || sudo cp -p $C/views/dashlets/sub-admin-dashboard.js $B/views/dashlets/sub-admin-dashboard.js
sudo cp $W/hk-badge.js $C/hk-badge.js; sudo cp $W/views/dashlets/sub-admin-dashboard.js $C/views/dashlets/sub-admin-dashboard.js
sudo chown www-data:www-data $C/hk-badge.js $C/views/dashlets/sub-admin-dashboard.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P257-DEPLOYED
