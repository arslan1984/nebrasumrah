#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p495-bak
[ -f $B/pu.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp -p $B/pu.bak $A/custom/Espo/Custom/EntryPoints/PublicUv.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P495-UNDONE
