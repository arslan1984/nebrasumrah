#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p34; B=$HOME/p33-bak
mkdir -p $B
if [ ! -f $B/removed.json ]; then
  sudo php $S/cleanup.php $B/removed.json "WEBSITE WB-261201-4EC63"
fi
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P34-DEPLOYED
