#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p140; B=$HOME/p140-bak; BK=$A/client/custom/src/views/c-package-booking/book6.js; PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -f $B/book6.js ]; then
  X=$(sha $BK)
  [ "$X" = "7f096e9cea2fc9309544110c2415611f502138ee21973ea0ed818d49bb5babdd" ] || [ "$X" = "d17e9b624202993857e1ee77906f74dbd9465f401e476fc112e216413be93949" ] || { echo "STOP: book6.js on the server is not the version p140 was built on. Nothing changed."; exit 1; }
  [ "$(sha $PR)" = "76645bc68d18190e8498f84f6ef96cd119815727224c48d13be2ac614fd20cb4" ] || { echo "STOP: Prepare.php on the server is not the version p140 was built on. Nothing changed."; exit 1; }
fi
php -l $S/Prepare.php >/dev/null
mkdir -p $B; [ -f $B/book6.js ] || sudo cp -p $BK $B/; [ -f $B/Prepare.php ] || sudo cp -p $PR $B/
sudo cp $S/book6.js $BK; sudo cp $S/Prepare.php $PR; sudo chown www-data:www-data $BK $PR
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P140-DEPLOYED
