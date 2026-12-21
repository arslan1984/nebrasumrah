#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p199; B=$HOME/p199-bak; W=/tmp/p199-w
sudo mkdir -p $B && sudo chown "$(id -u):$(id -g)" $B
echo "Templates that hold the footer:"; sudo grep -rl 'class="credit small"' $A/html || true
sudo chmod -R a+rwX $B
sudo python3 $S/p199-patch.py $A $B go
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P199-DEPLOYED
