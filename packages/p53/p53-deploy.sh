#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p53; BK=$A/data/p52-bak
sudo test -f $BK/p52-backup.json || { echo "no p52 backup found - nothing changed"; exit 1; }
sudo cp $BK/p52-backup.json $BK/p52-backup.before-p53.json
sudo cp $S/fix.php /tmp/p53-fix.php; sudo chmod 644 /tmp/p53-fix.php
sudo -u www-data php /tmp/p53-fix.php $A $BK
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P53-DEPLOYED
