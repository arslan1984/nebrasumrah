#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p254-bak; H=$A/custom/Espo/Custom/Hooks/CPackageBooking
[ -f $B/AutoPay.php ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
sudo cp $B/AutoPay.php $H/AutoPay.php; sudo chown www-data:www-data $H/AutoPay.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P254-UNDONE
