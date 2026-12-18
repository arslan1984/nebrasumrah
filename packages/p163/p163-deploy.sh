#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p163; B=$HOME/p163-bak
V=$A/client/custom/src/views/c-package-booking
PR=$A/custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  case "$(g $V/confirm7.js)" in 55fe366b08c6dd28c1619540e509c178d34ee7d27759859ba7c071566e4cc463|35f877ea157ad239d506637e91edf75ac891450a85cd214cae9afa83553c726c|193f4e36e872f2e3ea7fce0584e49f648d4621658609c0173b4598dff5dc3ad6|bc0e2ccd94683ea01190563902316a783b66573558ccb023618b86a6dddd51c3|a085fc5fc0a6c514e9fc4546fed3f9276e7bdf976944286c0b01c9f7806d8c4e|dd5b9700f40004c896752482692092525771ed674c18932b9bce530021b283c5) ;; *) echo "STOP: confirm7.js on the server is not the p157 to p162 version (run p157 first). Nothing changed."; exit 1;; esac
  case "$(g $PR)" in 36a35ad26dccdb521d8f4bd381abe07f6d8bdbc84d0a5666199ef18fa78656d1|a3af1f24121a3acb90726644857c78de4abdf1820b7e17120b2b4cf71574869b) ;; *) echo "STOP: Prepare.php on the server is not the p157 to p162 version (run p157 first). Nothing changed."; exit 1;; esac
  case "$(g $V/reserve7.js)" in 19c86e97c7e73f56294c9b68d63a6a91a5e244f6590ab300fc8df2657426eeb3|7e0937efef992f43b1da2ed054043f2d20d4b3fa493bac2038051f26138464ae|576aad00b96c19662abc6f7218fb12670cf9d5120e8ea61c814407cf6359692a|6a4468bcc65bc1b2e5e5d739575d39331edadc35d37532b1f50fd71e29a55199|f3b4a10e1e091ec2c224c9eda1b6be03031a5c3dc80111fe1e584fc5be2ec07a|a1f9b9b0cbef24bc35cccbfefd2e678611d3e224b8dfa0061384920863693665) ;; *) echo "STOP: reserve7.js on the server is not the p154 to p162 version. Nothing changed."; exit 1;; esac
  case "$(g $V/receipt6.js)" in 939bfdad2fee81ffc6e07240b5c1bfa35649391ac1ceea4d34011742cfe8d2f1|2473d62bc3df01480b1e26eb866cbbb21db6d0ba1d567410161cb38b5c5d9ad7) ;; *) echo "STOP: receipt6.js on the server is not the p154 to p162 version. Nothing changed."; exit 1;; esac
fi
php -l $S/Hooks/Prepare.php >/dev/null 2>&1 || { echo "STOP: Prepare.php has an error. Nothing changed."; exit 1; }
mkdir -p $B
for f in confirm7.js reserve7.js receipt6.js; do [ -f $B/$f ] || sudo cp -p $V/$f $B/; done
[ -f $B/Prepare.php ] || sudo cp -p $PR $B/
sudo cp $S/confirm7.js $S/reserve7.js $S/receipt6.js $V/
sudo cp $S/Hooks/Prepare.php $PR
sudo chown www-data:www-data $V/confirm7.js $V/reserve7.js $V/receipt6.js $PR
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P163-DEPLOYED
