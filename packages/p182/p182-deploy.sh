#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p182; B=$HOME/p182-bak
V=$A/client/custom/src/views
F=$V/c-package/live9.js
R=$V/c-package-booking/reserve7.js
C=$V/c-package-booking/receipt6.js
I=$A/custom/Espo/Modules/HotelKurki/Resources/i18n/en_US/CPackageBooking.json
D=$A/custom/Espo/Custom/Resources/metadata/clientDefs/CPackageBooking.json
L=$V/c-package-booking/list-record1.js
RV=$V/c-package-booking/review1.js
D4=$V/c-package-booking/detail4.js
CT2=$A/client/custom/src/controllers/c-package-booking2.js
CTL=$A/custom/Espo/Custom/Controllers/CPackageBooking.php
ED=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/CPackageBooking.json
UD=$A/custom/Espo/Modules/HotelKurki/Resources/metadata/entityDefs/User.json
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  case "$(g $F)" in
    41273dd6773dcb685d0818c3f8486d03c2f16643793952704419973b90fdb132|b41f71cd5d3803a98e44feb9e03dc083eac5e5e2b741e5c98d33534e38e00c3a|151e2395e9f0ed43156ff5be8a4f650f05030792bec6edf4a90d5c2d4b9ccbaa|c978230e96eadd32c3d55fd553d993826a0cb1818d6c69b3909fdbc5a361fa02|acc9704b80eacf86845ed9447ba9bea2ff7cab970876675d4da53420b1f374b8|549b23d19140ccaa3772a17db49f65e870538619e7207eace8c2930a8bdf7c2c|3a3097df9a7b4d149aa93321d5afe96d8931dd7e6c2e9f89fbc2a13fa427c1d7|a6d0f0e7b97927e77acd603530a0fe15b5d5a5199a86e557340d76d38765558a|3b45fb79399bf7af4b5ed4e2c315d7aebdb7873dc99481b00460dde65d77cca6|8820084d8eef7a0c98cafbdcef673baab63689d6ab584c1f7656eee26c648a95|c29bcea99697467de63b6816ae35596f2af39a34ec63328400cf08a6bc118cb6|7c1aa9745d72608bfd6537cd94e112049039a31e0cd2c2de4b4ea5a9677abfc7|43b0f62f715255fd5dff58956684758299ddef3d75fc5542fcf5407287b11765|d7d32f7e193eccf92ed4fc4b893935492fa315cc29bd892530d8476d0e5beee0|af381c926a2c401de49e9cb0ce97027c8c52d61b96f68a9562373a0501be8fd4) ;;
    *) echo "STOP: live9.js on the server is not a version p182 was built on. Nothing changed."; exit 1;;
  esac
  case "$(g $R)" in
    19c86e97c7e73f56294c9b68d63a6a91a5e244f6590ab300fc8df2657426eeb3|7e0937efef992f43b1da2ed054043f2d20d4b3fa493bac2038051f26138464ae|576aad00b96c19662abc6f7218fb12670cf9d5120e8ea61c814407cf6359692a|6a4468bcc65bc1b2e5e5d739575d39331edadc35d37532b1f50fd71e29a55199|f3b4a10e1e091ec2c224c9eda1b6be03031a5c3dc80111fe1e584fc5be2ec07a|a1f9b9b0cbef24bc35cccbfefd2e678611d3e224b8dfa0061384920863693665|fd4fce6a34b925216619288fb4eb0fd5e3efb51acb9edee5341ac0a5661c9530|ffeb4225d22131497c94613007c6db411746b1b059ffd414008963ed042790e7|9c8667fbcc66ce9c85720a777f0f445ea6b49ea5f9df380ec3b2635d5c6e1ef2|0c8331969dac9c8e46a39d71383e5eec3bf265aa573841820c2381c5eeb69130|ab77faabd7e18b607957ac77de7855af63520325989630566ff50bd11b3fc133) ;;
    *) echo "STOP: reserve7.js on the server is not a version p182 was built on (run p157 first). Nothing changed."; exit 1;;
  esac
  case "$(g $C)" in
    939bfdad2fee81ffc6e07240b5c1bfa35649391ac1ceea4d34011742cfe8d2f1|2473d62bc3df01480b1e26eb866cbbb21db6d0ba1d567410161cb38b5c5d9ad7|6e08e829b1ec5cea450f4f41ec9e120415e52069c76487d8418efc05ba3f23ba|8df6dbb3e2e9b6e81b284cb83c76c155a559329cc172079fd8b053a17f064e3c|8f06de0461ecc712665f9e841126ee8facd1d603dc6916be298d61559c028526) ;;
    *) echo "STOP: receipt6.js on the server is not a version p182 was built on (run p157 first). Nothing changed."; exit 1;;
  esac
  case "$(g $I)" in
    4cd6d1854399e3b9cc80614d2f701e319c0cf7fed2bc7c884601100795776ea7|5fd7b070de7600715fb0af323bf2aea9881e655b1d191ffa6b2dbbff4dc651ae) ;;
    *) echo "STOP: the CPackageBooking language file on the server is not a version p182 was built on. Nothing changed."; exit 1;;
  esac
  case "$(g $D)" in
    dc4fc7fefb16da34cf3f4cf993709e074a4e138a9a8f60528c248c731d626945|db51391d89291d0fc545b2d7a537211717c38cf1a87013dfc667bea86995d2ca) ;;
    *) echo "STOP: the CPackageBooking client definition on the server is not a version p182 was built on. Nothing changed."; exit 1;;
  esac
  [ "$(g $CTL)" = "3807c71980267885b9ef58f40d9039e8a3059d088d8ffb5b0f81d3e9761fe6f8" ] || { echo "STOP: the CPackageBooking controller on the server is not the version p182 was built on. Nothing changed."; exit 1; }
  [ "$(g $ED)" = "e0dc81b02cc08b8bd7d5773b6c76d83cd20b3c05199022e6359ef1c2eee0ef00" ] || { echo "STOP: the CPackageBooking field file on the server is not the version p182 was built on. Nothing changed."; exit 1; }
  [ "$(g $CT2)" = "f324acdd2d1d91ffb2393c3349dd6c8733aa687456b8d3166d519c736a79513e" ] || { echo "STOP: the booking route file on the server is not the version p182 was built on. Nothing changed."; exit 1; }
  [ "$(g $D4)" = "201aa49c8e8cfefb6054b0f78a4698c9273ad6e1db22fc2d0848f9267d6490e8" ] || { echo "STOP: detail4.js on the server is not the version p182 was built on. Nothing changed."; exit 1; }
  [ ! -f $UD ] || { echo "STOP: a User field file already exists in the module. Nothing changed."; exit 1; }
fi
php -l $S/Controllers/CPackageBooking.php >/dev/null 2>&1 || { echo "STOP: the controller has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/clientDefs-CPackageBooking.json ] || sudo cp -p $D $B/clientDefs-CPackageBooking.json
[ -f $B/CPackageBooking.json ] || sudo cp -p $I $B/
[ -f $B/Controller.php ] || sudo cp -p $CTL $B/Controller.php
[ -f $B/entityDefs-CPackageBooking.json ] || sudo cp -p $ED $B/entityDefs-CPackageBooking.json
[ -f $B/c-package-booking2.js ] || sudo cp -p $CT2 $B/
[ -f $B/detail4.js ] || sudo cp -p $D4 $B/
[ -f $B/list-record1.js ] || { [ -f $L ] && sudo cp -p $L $B/ || true; }
[ -f $B/live9.js ] || sudo cp -p $F $B/
[ -f $B/reserve7.js ] || sudo cp -p $R $B/
[ -f $B/receipt6.js ] || sudo cp -p $C $B/
sudo cp $S/live9.js $F
sudo cp $S/reserve7.js $R
sudo cp $S/receipt6.js $C
sudo cp $S/Meta/CPackageBooking.json $D
sudo cp $S/list-record1.js $L
sudo cp $S/review1.js $RV
sudo cp $S/detail4.js $D4
sudo cp $S/c-package-booking2.js $CT2
sudo cp $S/Controllers/CPackageBooking.php $CTL
sudo cp $S/Meta/entityDefs/CPackageBooking.json $ED
sudo cp $S/Meta/entityDefs/User.json $UD
sudo chown www-data:www-data $F $R $C $D $L $RV $D4 $CT2 $CTL $ED $UD
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P182-DEPLOYED
