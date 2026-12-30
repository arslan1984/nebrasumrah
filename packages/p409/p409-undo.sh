#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p409-bak; V=$A/client/custom/src/views; H=$A/custom/Espo/Custom
declare -A F=( [grlock]=$A/client/custom/src/hk-grlock.js [hklist]=$V/c-package-booking/hklist1.js [confirm]=$V/c-package-booking/confirm7.js [receipt]=$V/c-package-booking/receipt6.js [tba1]=$V/c-package-booking/tba1.js [live]=$V/c-package/live9.js [reserve]=$V/c-package-booking/reserve7.js [tba]=$H/Classes/HotelKurki/Tba.php [prepare]=$H/Hooks/CPackageBooking/Prepare.php )
[ -f $B/hklist.bak ] || { echo "STOP: no backup found. Nothing changed."; exit 1; }
for k in "${!F[@]}"; do sudo cp $B/$k.bak ${F[$k]}; sudo chown www-data:www-data ${F[$k]}; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P409-UNDONE
