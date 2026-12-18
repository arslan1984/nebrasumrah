#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p154; B=$HOME/p154-bak
V=$A/client/custom/src/views/c-package-booking
CT2=$A/client/custom/src/controllers/c-package-booking2.js
PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
CT=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
MD=$A/custom/Espo/Modules/HotelKurki/Resources
LY=$A/custom/Espo/Custom/Resources/layouts/CPackageBooking/list.json
sha() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ -d $A/custom/Espo/Modules/HotelKurki ] || { echo "STOP: the HotelKurki module folder is missing on the server. Nothing changed."; exit 1; }
  [ "$(sha $PR)" = "16524d9c44d59e921c25efb17c512ae28d6366b873299211db1ab11d5c71af16" ] || { echo "STOP: Prepare.php on the server is not the p145 version (run p144 and p145 first). Nothing changed."; exit 1; }
  [ "$(sha $CT)" = "b900c62ec848b91992ef4e7c4760e18b5b4d27e968b3dc32a79460b58e4ebbb2" ] || { echo "STOP: the CPackageBooking controller on the server is not the p145 version (run p145 first). Nothing changed."; exit 1; }
  [ "$(sha $CT2)" = "99e3ee045a627c08fdc15de9b036353c51912f92a202ff2040342a042da8d47c" ] || { echo "STOP: the booking route file on the server is not the version p154 was built on. Nothing changed."; exit 1; }
  case "$(sha $V/receipt6.js)" in
    5eb28f0ddcdf6cb11e392080e96c0bff50bcff652bda4183484cae72003688f0|586dd26c134f7772613d922704e483fe5a6df963edddbb99f77647b66b1ac5da|fdab8df9a7e37ec9bd70b01e9db69c3751ac999df913bf4ee9c8159f45b06e7f|a082eb90dc7fef0c1bfc69c05f9360f11c7b4f1375ab9c45a169bdff78f804cd|82de15752ee9b1ef2fe2e614472db889108cee2ebf84e6036406f047f4456d0a|4ac3f3ec1c809c105a1e7028fdfbf1a468b9190344a6d4f2349fd29bd80c875a|ae412d0e30ad144396c389e03e052f14da9bec9406f15245c79fb11c8b3d7b29|345e509a8c9a9ec470330fac5da490e4386b96141e2d373a2389e66d0df1c933) ;;
    *) echo "STOP: receipt6.js on the server is not the p146 to p153 version. Nothing changed."; exit 1;;
  esac
fi
for f in Hooks/Prepare.php Controllers/CPackageBooking.php; do php -l $S/$f >/dev/null 2>&1 || { echo "STOP: $f has an error. Nothing changed."; exit 1; }; done
mkdir -p $B
[ -f $B/Prepare.php ] || sudo cp -p $PR $B/
[ -f $B/CPackageBooking.php ] || sudo cp -p $CT $B/
[ -f $B/c-package-booking2.js ] || sudo cp -p $CT2 $B/
[ -f $B/receipt6.js ] || sudo cp -p $V/receipt6.js $B/
if [ -f $LY ] && [ "$(sha $LY)" = "474464fc800de3b95c99777d85cdeb025282f75fc216b3fbf53b9d51afe1be0d" ]; then [ -f $B/list.json ] || sudo cp -p $LY $B/; sudo cp $S/Meta/list.json $LY; sudo chown www-data:www-data $LY; echo "list layout updated"; else echo "note: the Package Bookings list layout on the server was changed by hand, so it was left as it is"; fi
sudo cp $S/Hooks/Prepare.php $PR
sudo cp $S/Controllers/CPackageBooking.php $CT
sudo cp $S/c-package-booking2.js $CT2
sudo cp $S/receipt6.js $V/receipt6.js
sudo cp $S/reserve7.js $V/reserve7.js
sudo cp $S/confirm7.js $V/confirm7.js
sudo mkdir -p $MD/metadata/entityDefs $MD/i18n/en_US
sudo cp $S/Meta/entityDefs/CPackageBooking.json $MD/metadata/entityDefs/CPackageBooking.json
sudo cp $S/Meta/i18n/CPackageBooking.json $MD/i18n/en_US/CPackageBooking.json
sudo chown www-data:www-data $PR $CT $CT2 $V/receipt6.js $V/reserve7.js $V/confirm7.js $MD/metadata/entityDefs/CPackageBooking.json $MD/i18n/en_US/CPackageBooking.json
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
# the bookings made before this change: give them their stage and status (best effort)
eval "$(sudo php -r '$c=(include "/var/www/espocrm/data/config.php")["database"]; echo "DBN=".escapeshellarg($c["dbname"])." DBU=".escapeshellarg($c["user"])." DBP=".escapeshellarg($c["password"]).";";')" || true
MYSQL_PWD="$DBP" mysql -u "$DBU" "$DBN" -e "UPDATE c_package_booking SET stage='TV', flow_status='Confirmed for Travel' WHERE stage IS NULL AND status='Confirmed' AND deleted=0; UPDATE c_package_booking SET stage='UR', flow_status='Reserved' WHERE stage IS NULL AND status='On Hold' AND deleted=0; UPDATE c_package_booking SET stage='UR', flow_status=status WHERE stage IS NULL AND status IN ('Expired','Cancelled') AND deleted=0;" 2>/dev/null && echo "old bookings updated" || echo "note: old bookings were not updated (they still work)"
sudo systemctl reload php8.3-fpm
echo P154-DEPLOYED
