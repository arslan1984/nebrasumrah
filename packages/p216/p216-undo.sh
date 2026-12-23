#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p216
sudo cp $S/tab.php /tmp/pkg-tab215.php; sudo chmod 644 /tmp/pkg-tab215.php; sudo -u www-data php /tmp/pkg-tab215.php $A undo; sudo rm -f /tmp/pkg-tab215.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P215-UNDONE
