#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p213; B=$HOME/p213-bak
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
R2=$A/client/custom/src/controllers/c-package-booking2.js
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
for f in $CT $V/review1.js $R2 $ED; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKREV182" $CT || { echo "STOP: the booking review code is not on the server (run p182 to p192 first). Nothing changed."; exit 1; }
mkdir -p $B/w
cp $S/dept.php.txt $S/p213-php.py $S/p213-js.py $S/p213-ed.py $S/tab.php $B/w/
sudo cp -p $CT /tmp/p213-C.php; sudo cp -p $V/review1.js /tmp/p213-rv.js; sudo cp -p $R2 /tmp/p213-r2.js; sudo cp -p $ED /tmp/p213-ed.json
sudo chmod 666 /tmp/p213-*
python3 $S/p213-php.py /tmp/p213-C.php $S/dept.php.txt
php -l /tmp/p213-C.php >/dev/null 2>&1 || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
python3 $S/p213-js.py route /tmp/p213-r2.js
python3 $S/p213-js.py review /tmp/p213-rv.js
node --check /tmp/p213-r2.js 2>/dev/null && node --check /tmp/p213-rv.js 2>/dev/null || echo "note: node not available, JS syntax not pre-checked"
python3 $S/p213-ed.py /tmp/p213-ed.json
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/review1.js ] || sudo cp -p $V/review1.js $B/
[ -f $B/c-package-booking2.js ] || sudo cp -p $R2 $B/
[ -f $B/entityDefs.json ] || sudo cp -p $ED $B/entityDefs.json
sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
sudo cp /tmp/p213-C.php $CT; sudo cp /tmp/p213-rv.js $V/review1.js; sudo cp /tmp/p213-r2.js $R2; sudo cp /tmp/p213-ed.json $ED
sudo cp $S/queue1.js $V/queue1.js; sudo cp $S/dept1.js $V/dept1.js
sudo chown www-data:www-data $CT $V/review1.js $V/queue1.js $V/dept1.js $R2 $ED
sudo cp $S/tab.php /tmp/pkg-tab213.php; sudo chmod 644 /tmp/pkg-tab213.php; sudo -u www-data php /tmp/pkg-tab213.php $A
rm -f /tmp/p213-*
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P213-DEPLOYED
