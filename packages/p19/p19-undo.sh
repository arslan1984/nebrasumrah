#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p19-bak; C=$A/client/custom/src; H=$A/custom/Espo/Custom
sudo cp -p $B/views/c-package-booking/receipt6.js $C/views/c-package-booking/receipt6.js
sudo cp -p $B/views/c-group-booking/receipt2.js $C/views/c-group-booking/receipt2.js
sudo cp -p $B/HkPay.php $H/Api/HkPay.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P19-UNDONE
