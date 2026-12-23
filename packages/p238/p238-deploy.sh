#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p238; B=$HOME/p238-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking; H=$A/custom/Espo/Custom/Hooks/CPackageBooking
mkdir -p $W
for f in $V/reserve7.js $H/Prepare.php; do
  sudo grep -q "HKSHARE238" $f && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
for f in reserve7.js confirm7.js; do
  sudo cat $V/$f > $W/$f
  python3 $S/p238-js.py $W/$f || { echo "STOP: patch failed on $f. Nothing changed."; exit 1; }
done
for f in Prepare.php AutoVoucher.php; do
  sudo cat $H/$f > $W/$f
  python3 $S/p238-php.py $W/$f || { echo "STOP: patch failed on $f. Nothing changed."; exit 1; }
  php -l $W/$f >/dev/null || { echo "STOP: PHP check failed on $f. Nothing changed."; exit 1; }
done
for f in reserve7.js confirm7.js; do [ -f $B/$f ] || sudo cp -p $V/$f $B/$f; done
for f in Prepare.php AutoVoucher.php; do [ -f $B/$f ] || sudo cp -p $H/$f $B/$f; done
for f in reserve7.js confirm7.js; do sudo cp $W/$f $V/$f; sudo chown www-data:www-data $V/$f; done
for f in Prepare.php AutoVoucher.php; do sudo cp $W/$f $H/$f; sudo chown www-data:www-data $H/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P238-DEPLOYED
