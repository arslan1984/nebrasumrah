#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p214; B=$HOME/p214-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
R2=$A/client/custom/src/controllers/c-package-booking2.js
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
sudo rm -f /tmp/p213-* /tmp/pkg-tab213.php
for f in $CT $V/review1.js $R2 $ED; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKREV182" $CT || { echo "STOP: the booking review code is not on the server (run p182 to p192 first). Nothing changed."; exit 1; }
sudo grep -q "HKDEPT213" $CT && { echo "STOP: the department queue is already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $CT > $W/C.php; sudo cat $V/review1.js > $W/rv.js; sudo cat $R2 > $W/r2.js; sudo cat $ED > $W/ed.json
python3 $S/p213-php.py $W/C.php $S/dept.php.txt
php -l $W/C.php >/dev/null 2>&1 || { echo "STOP: the patched controller has an error. Nothing changed."; exit 1; }
python3 $S/p213-js.py route $W/r2.js
python3 $S/p213-js.py review $W/rv.js
python3 $S/p213-ed.py $W/ed.json
python3 -c "import json;json.load(open('$W/ed.json'))" || { echo "STOP: field file error. Nothing changed."; exit 1; }
[ -f $B/Controller.php ] || sudo cp -p $CT $B/Controller.php
[ -f $B/review1.js ] || sudo cp -p $V/review1.js $B/
[ -f $B/c-package-booking2.js ] || sudo cp -p $R2 $B/
[ -f $B/entityDefs.json ] || sudo cp -p $ED $B/entityDefs.json
sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
sudo cp $W/C.php $CT; sudo cp $W/rv.js $V/review1.js; sudo cp $W/r2.js $R2; sudo cp $W/ed.json $ED
sudo cp $S/queue1.js $V/queue1.js; sudo cp $S/dept1.js $V/dept1.js
sudo chown www-data:www-data $CT $V/review1.js $V/queue1.js $V/dept1.js $R2 $ED
sudo cp $S/tab.php /tmp/pkg-tab214.php; sudo chmod 644 /tmp/pkg-tab214.php; sudo -u www-data php /tmp/pkg-tab214.php $A; sudo rm -f /tmp/pkg-tab214.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P214-DEPLOYED
