#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p197; B=$HOME/p197-bak
V=$A/client/custom/src/views
EP=$A/custom/Espo/Custom/EntryPoints/LiveSignal.php
JS=$A/client/custom/src/hk-live.js
CJ=$A/custom/Espo/Custom/Resources/metadata/app/client.json
L=$V/c-package/live9.js; RC=$V/c-package-booking/receipt6.js; RV=$V/c-package-booking/review1.js
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
chk() { [ "$(g $1)" = "$2" ] || { echo "STOP: $1 on the server is not the version this was built on (run p196 first). Nothing changed."; exit 1; }; }
if [ ! -d $B ]; then
  chk $L 0fb581fe1d0f8702c2b6618bef74984d03b5db9517658fa6ef7f7d4a8ad589eb
  chk $RC 9e1fe3d8f92281d91da765a3ec7f08c26e784ed927af1c34f2c1aa6decdc2dc6
  chk $RV 1d667711754ca8175c8dfc72ab10df002d6f74c91fabbcb07e2fc36974a1b31d
fi
php -l $S/LiveSignal.php >/dev/null 2>&1 || { echo "STOP: LiveSignal.php has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/live9.js ] || sudo cp -p $L $B/
[ -f $B/receipt6.js ] || sudo cp -p $RC $B/
[ -f $B/review1.js ] || sudo cp -p $RV $B/
[ -f $B/client.json ] || sudo cp -p $CJ $B/
sudo cp $S/live9.js $L; sudo cp $S/receipt6.js $RC; sudo cp $S/review1.js $RV
sudo cp $S/LiveSignal.php $EP; sudo cp $S/hk-live.js $JS
sudo cp $CJ /tmp/p197-client.json; sudo chown "$(id -u):$(id -g)" /tmp/p197-client.json
python3 $S/p197-addscript.py /tmp/p197-client.json
sudo cp /tmp/p197-client.json $CJ; rm -f /tmp/p197-client.json
sudo chown www-data:www-data $L $RC $RV $EP $JS $CJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P197-DEPLOYED
