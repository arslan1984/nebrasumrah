#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p21-bak; C=$A/client/custom/src; D=$A/custom/Espo/Custom/Classes/HotelKurki/Accounting
sudo cp -p $B/hk-agentfix.js $C/hk-agentfix.js
sudo cp -p $B/Quote.php $D/Quote.php
sudo cp -p $B/RateBook.php $D/RateBook.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P21-UNDONE
