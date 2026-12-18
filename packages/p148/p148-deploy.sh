#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p148; B=$HOME/p148-bak
R=$A/client/custom/src/views/c-package-booking/receipt6.js
U=$A/client/custom/src/views/c-package/umrah6.js
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  r=$(sha $R); u=$(sha $U)
  case "$r" in 5eb28f0ddcdf6cb11e392080e96c0bff50bcff652bda4183484cae72003688f0|586dd26c134f7772613d922704e483fe5a6df963edddbb99f77647b66b1ac5da) ;; *) echo "STOP: receipt6.js on the server is not the p146 or p147 version (run p146 first). Nothing changed."; exit 1;; esac
  case "$u" in 2ddd88d7ece5cf64e911c07cdeb6eaf986890cfd12005157726a547982c37fd0|b6d5bc769066601dd1ee0fdbc3699fda89ecc174ccd7562d98c677ddbe74b007) ;; *) echo "STOP: umrah6.js on the server is not the version p148 was built on. Nothing changed."; exit 1;; esac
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
echo P148-DEPLOYED
