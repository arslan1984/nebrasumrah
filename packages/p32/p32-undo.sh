#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p32-bak
sudo chown -R www-data:www-data $A/custom/Espo/Custom $A/client/custom/src
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P32-UNDONE
