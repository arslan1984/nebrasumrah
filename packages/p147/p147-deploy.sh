#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p147; B=$HOME/p147-bak
R=$A/client/custom/src/views/c-package-booking/receipt6.js
U=$A/client/custom/src/views/c-package/umrah6.js
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(sha $R)" = "5eb28f0ddcdf6cb11e392080e96c0bff50bcff652bda4183484cae72003688f0" ] || { echo "STOP: receipt6.js on the server is not the p146 version (run p146 first). Nothing changed."; exit 1; }
  [ "$(sha $U)" = "2ddd88d7ece5cf64e911c07cdeb6eaf986890cfd12005157726a547982c37fd0" ] || { echo "STOP: umrah6.js on the server is not the version p147 was built on. Nothing changed."; exit 1; }
fi
mkdir -p $B
[ -f $B/receipt6.js ] || sudo cp -p $R $B/
[ -f $B/umrah6.js ] || sudo cp -p $U $B/
sudo cp $S/receipt6.js $R
sudo cp $S/umrah6.js $U
sudo chown www-data:www-data $R $U
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P147-DEPLOYED
