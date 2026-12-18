#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p129; B=$HOME/p129-bak; L=$A/client/custom/src/views/c-air-group/live3.js
if [ ! -f $B/live3.js ]; then
  [ "$(sudo sha256sum $L | cut -d' ' -f1)" = "d44c531aaa1409fbe1c4479d1fdff9602bd5c5f7eaba449387724946bdc83c31" ] || { echo "STOP: live3.js on the server is not the version p129 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/live3.js ] || sudo cp -p $L $B/
sudo cp $S/live3.js $L; sudo chown www-data:www-data $L
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P129-DEPLOYED
