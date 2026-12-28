#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p307-bak
[ -d $B/client ] || { echo "STOP: no backup. Nothing changed."; exit 1; }
for f in $(cd $B && find client custom -type f); do sudo cp $B/$f $A/$f; sudo chown www-data:www-data $A/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P307-UNDONE
