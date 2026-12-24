#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p255; B=$HOME/p255-bak
H=$A/custom/Espo/Custom/Hooks
for E in CPackageBooking CGroupBooking; do
  sudo grep -q "HKNOCR255" $H/$E/Credit.php && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
for E in CPackageBooking CGroupBooking; do
  mkdir -p $B/$E
  [ -f $B/$E/Credit.php ] || sudo cp -p $H/$E/Credit.php $B/$E/Credit.php
  sudo cp $S/files/$E/Credit.php $H/$E/Credit.php; sudo chown www-data:www-data $H/$E/Credit.php
done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P255-DEPLOYED
