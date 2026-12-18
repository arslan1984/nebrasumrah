#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p198-bak; C=$A/custom/Espo/Custom; V=$A/client/custom/src/views
[ -d $B ] || { echo "Nothing to undo: no backup found."; exit 1; }
sudo cp -p $B/Prepare.php $C/Hooks/CPackageBooking/Prepare.php
sudo cp -p $B/LiveSignal.php $C/EntryPoints/LiveSignal.php
sudo cp -p $B/live9.js $V/c-package/live9.js
sudo cp -p $B/detail4.js $V/c-package-booking/detail4.js
sudo rm -f $C/Classes/HotelKurki/HoldReminders.php
for r in metadata/entityDefs/CPackage.json metadata/entityDefs/CPackageBooking.json i18n/en_US/CPackage.json layouts/CPackage/detail.json layouts/CPackage/edit.json; do sudo cp -p $B/res/$r $C/Resources/$r; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P198-UNDONE
