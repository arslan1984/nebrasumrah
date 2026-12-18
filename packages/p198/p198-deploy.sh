#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p198; B=$HOME/p198-bak
V=$A/client/custom/src/views; C=$A/custom/Espo/Custom
PRE=$C/Hooks/CPackageBooking/Prepare.php; LS=$C/EntryPoints/LiveSignal.php; HR=$C/Classes/HotelKurki/HoldReminders.php
LV=$V/c-package/live9.js; DT=$V/c-package-booking/detail4.js
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
chk() { [ "$(g $1)" = "$2" ] || { echo "STOP: $1 on the server is not the version this was built on (p197 must be deployed first). Nothing changed."; exit 1; }; }
if [ ! -d $B ]; then
  chk $PRE 6df172eb9dc1e16d518be390854f5c0c30f707a17523c0eef884c953291376fc
  chk $LV f22c867ba434320ba4e81540e38501582e48096bd4f35c67fdbd6af887ec7c71
  chk $DT 877c8eaea286db405adeb3f0038a3097e5131ec2af42a45120efd4d8adbe95e7
  chk $LS 8ee9fa4cff73eadcb8362f657947ae465b71aa1caf77e16ae6eb0af75bf234f3
fi
for f in Prepare.php HoldReminders.php LiveSignal.php; do php -l $S/$f >/dev/null 2>&1 || { echo "STOP: $f has an error. Nothing changed."; exit 1; }; done
mkdir -p $B/res
for x in "$PRE" "$LS" "$LV" "$DT"; do [ -f $B/$(basename $x) ] || sudo cp -p $x $B/; done
M=$C/Resources
for r in metadata/entityDefs/CPackage.json metadata/entityDefs/CPackageBooking.json i18n/en_US/CPackage.json layouts/CPackage/detail.json layouts/CPackage/edit.json; do
  mkdir -p $B/res/$(dirname $r); [ -f $B/res/$r ] || sudo cp -p $M/$r $B/res/$r
done
sudo cp $S/Prepare.php $PRE; sudo cp $S/LiveSignal.php $LS; sudo cp $S/HoldReminders.php $HR
sudo cp $S/live9.js $LV; sudo cp $S/detail4.js $DT
W=/tmp/p198-w; rm -rf $W; mkdir -p $W/custom/Espo/Custom
sudo cp -r $M $W/custom/Espo/Custom/Resources; sudo chown -R "$(id -u):$(id -g)" $W
python3 $S/p198-patch.py $W
for r in metadata/entityDefs/CPackage.json metadata/entityDefs/CPackageBooking.json i18n/en_US/CPackage.json layouts/CPackage/detail.json layouts/CPackage/edit.json; do sudo cp $W/custom/Espo/Custom/Resources/$r $M/$r; done
rm -rf $W
sudo chown www-data:www-data $PRE $LS $HR $LV $DT
sudo chown -R www-data:www-data $M
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P198-DEPLOYED
