#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p199; B=$HOME/p199-bak
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo python3 $S/p199-patch.py $A $B undo
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P199-UNDONE
