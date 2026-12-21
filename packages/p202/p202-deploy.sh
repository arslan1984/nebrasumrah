#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p202; V=$A/client/custom/src; CJ=$A/custom/Espo/Custom/Resources/metadata/app/client.json
sudo cp -p $CJ $HOME/p202-client.json.bak
sudo cp $CJ /tmp/p202-client.json; sudo chown "$(id -u):$(id -g)" /tmp/p202-client.json
python3 $S/p202-strip.py /tmp/p202-client.json
sudo cp /tmp/p202-client.json $CJ; rm -f /tmp/p202-client.json
sudo chown www-data:www-data $CJ
sudo rm -f $V/hk-laptop.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P202-LAPTOP-REMOVED
