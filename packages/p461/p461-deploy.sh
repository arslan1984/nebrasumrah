#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p461; B=$HOME/p461-bak; W=$B/w
F1=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
F2=$A/client/custom/src/views/c-package-booking/confirm7.js
F3=$A/client/custom/src/views/c-package-booking/dept1.js
for F in $F1 $F2 $F3; do
  sudo test -f $F || { echo "STOP: $F not found. Nothing changed."; exit 1; }
  sudo grep -q "HKPI461" $F && { echo "STOP: already installed. Nothing changed."; exit 1; }
done
mkdir -p $W
sudo cat $F1 > $W/cpb.php; sudo cat $F2 > $W/c7.js; sudo cat $F3 > $W/d1.js
python3 $S/p461-patch.py php $W/cpb.php || { echo "STOP: patch failed for CPackageBooking.php (differs from what was expected). Nothing changed."; exit 1; }
python3 $S/p461-patch.py conf $W/c7.js || { echo "STOP: patch failed for confirm7.js (differs from what was expected). Nothing changed."; exit 1; }
python3 $S/p461-patch.py dept $W/d1.js || { echo "STOP: patch failed for dept1.js (differs from what was expected). Nothing changed."; exit 1; }
php -l $W/cpb.php > /dev/null || { echo "STOP: PHP check failed. Nothing changed."; exit 1; }
# the photo folder must not be readable from the web
sudo mkdir -p $A/data/hk-passports; sudo chown www-data:www-data $A/data/hk-passports; sudo chmod 775 $A/data/hk-passports
echo probe | sudo -u www-data tee $A/data/hk-passports/probe.img > /dev/null
CODE=$(curl -sk -o /dev/null -w '%{http_code}' -H 'Host: nebrasumrah.com' https://127.0.0.1/data/hk-passports/probe.img || echo 000)
sudo rm -f $A/data/hk-passports/probe.img
if [ "$CODE" = "200" ]; then echo "STOP: the photo folder can be opened from the web (code 200). Nothing changed."; exit 1; fi
echo "Web check of the photo folder: $CODE (not 200 = protected)"
[ -f $B/cpb.bak ] || sudo cp -p $F1 $B/cpb.bak
[ -f $B/c7.bak ] || sudo cp -p $F2 $B/c7.bak
[ -f $B/d1.bak ] || sudo cp -p $F3 $B/d1.bak
sudo cp $W/cpb.php $F1; sudo cp $W/c7.js $F2; sudo cp $W/d1.js $F3
sudo chown www-data:www-data $F1 $F2 $F3
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P461-DEPLOYED
