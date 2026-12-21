#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p204; B=$HOME/p204-bak
PRE=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php; RV=$A/client/custom/src/views/c-package-booking/reserve7.js
mkdir -p $B
[ -f $B/Prepare.php ] || sudo cp -p $PRE $B/
[ -f $B/reserve7.js ] || sudo cp -p $RV $B/
sudo cp $PRE /tmp/p204-P.php; sudo cp $RV /tmp/p204-R.js; sudo chown "$(id -u):$(id -g)" /tmp/p204-P.php /tmp/p204-R.js
python3 $S/p204-patch.py php /tmp/p204-P.php > /tmp/p204.out
python3 $S/p204-patch.py js /tmp/p204-R.js >> /tmp/p204.out
cat /tmp/p204.out
grep -q STOP /tmp/p204.out && { echo "Nothing changed."; rm -f /tmp/p204-P.php /tmp/p204-R.js; exit 1; }
php -l /tmp/p204-P.php >/dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
sudo cp /tmp/p204-P.php $PRE; sudo cp /tmp/p204-R.js $RV; rm -f /tmp/p204-P.php /tmp/p204-R.js
sudo chown www-data:www-data $PRE $RV
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P204-DEPLOYED
