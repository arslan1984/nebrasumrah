#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p388; B=$HOME/p388-bak; W=$B/w
H=$A/custom/Espo/Custom/Hooks/CPackageBooking; V=$A/client/custom/src/views
F1=$H/Prepare.php; F2=$H/GroupBatch.php; F3=$V/c-package-booking/reserve7.js; F4=$V/c-package/live9.js
for F in $F1 $F2 $F3 $F4; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKNS388" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W
sudo cat $F1 > $W/Prepare.php; sudo cat $F2 > $W/GroupBatch.php; sudo cat $F3 > $W/reserve7.js; sudo cat $F4 > $W/live9.js
python3 $S/p388-patch.py prepare $W/Prepare.php && python3 $S/p388-patch.py groupbatch $W/GroupBatch.php && python3 $S/p388-patch.py reserve $W/reserve7.js && python3 $S/p388-patch.py live $W/live9.js || { echo "STOP: patch failed (a file differs from what was expected). Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null && php -l $W/GroupBatch.php >/dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
[ -f $B/Prepare.php ] || { sudo cp -p $F1 $B/Prepare.php; sudo cp -p $F2 $B/GroupBatch.php; sudo cp -p $F3 $B/reserve7.js; sudo cp -p $F4 $B/live9.js; }
sudo cp $W/Prepare.php $F1; sudo cp $W/GroupBatch.php $F2; sudo cp $W/reserve7.js $F3; sudo cp $W/live9.js $F4
sudo chown www-data:www-data $F1 $F2 $F3 $F4
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
cd $A && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P388-DEPLOYED
