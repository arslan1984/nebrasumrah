#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p291-bak
V=client/custom/src/views
FILES="$V/c-package-booking/book6.js $V/c-package-booking/confirm7.js $V/c-package-booking/receipt6.js $V/c-package-booking/reserve7.js $V/c-package/live9.js $V/c-package/umrah6.js $V/welcome/index.js"
for f in $FILES; do [ -f $B/orig/$f ] || { echo "STOP: no backup of $f. Nothing changed."; exit 1; }; done
for f in $FILES; do sudo cp $B/orig/$f $A/$f; sudo chown www-data:www-data $A/$f; done
sudo rm -f $A/client/custom/res/home/logo-kaaba.svg $A/client/custom/res/home/logo-dome.svg
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P291-UNDONE
