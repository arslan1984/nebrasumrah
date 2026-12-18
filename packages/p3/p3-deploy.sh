#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p3; C=$A/custom/Espo/Custom/EntryPoints
for f in VoucherAnalysis GroupReport; do
  sudo cp $S/custom/Espo/Custom/EntryPoints/$f.php $C/$f.php
  sudo php -l $C/$f.php
  sudo chown www-data:www-data $C/$f.php
done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P3-DEPLOYED
