#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p291; B=$HOME/p291-bak; W=$B/w
V=client/custom/src/views
FILES="$V/c-package-booking/book6.js $V/c-package-booking/confirm7.js $V/c-package-booking/receipt6.js $V/c-package-booking/reserve7.js $V/c-package/live9.js $V/c-package/umrah6.js $V/welcome/index.js"
for f in $FILES; do sudo test -f $A/$f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKSVG291" $A/$V/c-package/live9.js && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W $B/orig
for f in $FILES; do mkdir -p $W/$(dirname $f); sudo cat $A/$f > $W/$f; python3 $S/p291-patch.py $W/$f $S || { echo "STOP: patch failed on $f. Nothing changed."; exit 1; }; done
for f in $FILES; do mkdir -p $B/orig/$(dirname $f); [ -f $B/orig/$f ] || sudo cp -p $A/$f $B/orig/$f; done
for f in $FILES; do sudo cp $W/$f $A/$f; sudo chown www-data:www-data $A/$f; done
R=$A/client/custom/res/home
sudo cp $S/logo-kaaba.svg $S/logo-dome.svg $R/; sudo chown www-data:www-data $R/logo-kaaba.svg $R/logo-dome.svg
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P291-DEPLOYED
