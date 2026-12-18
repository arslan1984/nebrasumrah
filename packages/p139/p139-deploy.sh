#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p139; B=$HOME/p139-bak
mkdir -p $B; [ -f $B/config.php ] || sudo cp -p $A/data/config.php $B/config.php
sudo cp $S/tabfix.php /tmp/hk-tabfix.php; sudo chmod 644 /tmp/hk-tabfix.php
sudo -u www-data php /tmp/hk-tabfix.php $A
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
sudo rm -f /tmp/hk-tabfix.php
echo P139-DEPLOYED
