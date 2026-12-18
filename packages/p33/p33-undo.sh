#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p33; B=$HOME/p33-bak
cd $B && find . -type f -name '*.js' | while read f; do sudo cp -p "$B/$f" "$A/$f"; done
[ -f $B/removed.json ] && sudo -u www-data php $S/restore.php $B/removed.json
sudo chown -R www-data:www-data $A/client/custom/src
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P33-UNDONE
