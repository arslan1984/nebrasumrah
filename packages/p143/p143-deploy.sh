#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p143; B=$HOME/p143-bak; BK=$A/client/custom/src/views/c-package-booking/book6.js; PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -f $B/book6.js ]; then
  X=$(sha $BK)
  [ "$X" = "bf7c5d4a2a337c3c8d9c72600cf3d4f2859b110ffdba49d92c1c8c4e6ab026b3" ] || [ "$X" = "243cd64a4c44bc2d6bc482b573d074826427106a1ef05c9d48d3691abf562def" ] || { echo "STOP: book6.js on the server is not the version p143 was built on (run p140 or p141 first). Nothing changed."; exit 1; }
  Y=$(sha $PR)
  [ "$Y" = "03d98fd697e84f587e1581c8cc4cfa13a4284565a1305b160a23e388284e7b8b" ] || [ "$Y" = "76645bc68d18190e8498f84f6ef96cd119815727224c48d13be2ac614fd20cb4" ] || { echo "STOP: Prepare.php on the server is not the version p143 was built on. Nothing changed."; exit 1; }
fi
php -l $S/Prepare.php >/dev/null
mkdir -p $B; [ -f $B/book6.js ] || sudo cp -p $BK $B/; [ -f $B/Prepare.php ] || sudo cp -p $PR $B/
sudo cp $S/book6.js $BK; sudo cp $S/Prepare.php $PR; sudo chown www-data:www-data $BK $PR
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P143-DEPLOYED
