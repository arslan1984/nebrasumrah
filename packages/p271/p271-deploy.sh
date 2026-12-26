#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p271; B=$HOME/p271-bak; W=$B/w
V=$A/client/custom/src/views/c-package-booking
R2=$A/client/custom/src/controllers/c-package-booking2.js
P=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
RH=$A/custom/Espo/Custom/Classes/Jobs/ReleaseHolds.php
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
for f in $P $RH $R2 $ED $V/reserve7.js $V/confirm7.js; do sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo test -d $A/vendor/dompdf || { echo "STOP: the PDF library is missing. Nothing changed."; exit 1; }
sudo grep -q "HKTBA271" $P && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $P > $W/Prepare.php; sudo cat $RH > $W/ReleaseHolds.php; sudo cat $R2 > $W/c2.js; sudo cat $ED > $W/ed.json; sudo cat $V/reserve7.js > $W/reserve7.js; sudo cat $V/confirm7.js > $W/confirm7.js
python3 $S/p271-patch.py php $W/Prepare.php || { echo "STOP: Prepare patch failed. Nothing changed."; exit 1; }
python3 $S/p271-patch.py release $W/ReleaseHolds.php || { echo "STOP: release patch failed. Nothing changed."; exit 1; }
python3 $S/p271-patch.py route $W/c2.js || { echo "STOP: route patch failed. Nothing changed."; exit 1; }
python3 $S/p271-patch.py ed $W/ed.json || { echo "STOP: entityDefs patch failed. Nothing changed."; exit 1; }
python3 $S/p271-patch.py reserve $W/reserve7.js || { echo "STOP: reserve patch failed. Nothing changed."; exit 1; }
python3 $S/p271-patch.py confirm $W/confirm7.js || { echo "STOP: confirm patch failed. Nothing changed."; exit 1; }
php -l $W/Prepare.php >/dev/null && php -l $W/ReleaseHolds.php >/dev/null && php -l $S/files/Tba.php >/dev/null && php -l $S/files/TbaDoc.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
python3 -c "import json;json.load(open('$W/ed.json'))" || { echo "STOP: entityDefs not valid. Nothing changed."; exit 1; }
for f in Prepare.php:$P ReleaseHolds.php:$RH c-package-booking2.js:$R2 entityDefs.json:$ED reserve7.js:$V/reserve7.js confirm7.js:$V/confirm7.js; do n=${f%%:*}; o=${f#*:}; [ -f $B/$n ] || sudo cp -p $o $B/$n; done
sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
sudo cp $W/Prepare.php $P; sudo cp $W/ReleaseHolds.php $RH; sudo cp $W/c2.js $R2; sudo cp $W/ed.json $ED; sudo cp $W/reserve7.js $V/reserve7.js; sudo cp $W/confirm7.js $V/confirm7.js
sudo cp $S/files/Tba.php $A/custom/Espo/Custom/Classes/HotelKurki/Tba.php
sudo cp $S/files/TbaDoc.php $A/custom/Espo/Custom/Hooks/CPackageBooking/TbaDoc.php
sudo cp $S/files/tba1.js $V/tba1.js; sudo cp $S/files/tbapick1.js $V/tbapick1.js
sudo chown www-data:www-data $P $RH $R2 $ED $V/reserve7.js $V/confirm7.js $V/tba1.js $V/tbapick1.js $A/custom/Espo/Custom/Classes/HotelKurki/Tba.php $A/custom/Espo/Custom/Hooks/CPackageBooking/TbaDoc.php
sudo cp $S/tab.php /tmp/pkg-tab271.php; sudo chmod 644 /tmp/pkg-tab271.php; sudo -u www-data php /tmp/pkg-tab271.php $A
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P271-DEPLOYED
