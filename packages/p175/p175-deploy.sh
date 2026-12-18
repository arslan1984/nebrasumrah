#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p175; B=$HOME/p175-bak
F=$A/client/custom/src/views/c-package/live9.js
R=$A/client/custom/src/views/c-package-booking/reserve7.js
if [ ! -d $B ]; then
  H=$(sudo sha256sum $F | cut -d' ' -f1)
  case "$H" in
    41273dd6773dcb685d0818c3f8486d03c2f16643793952704419973b90fdb132|b41f71cd5d3803a98e44feb9e03dc083eac5e5e2b741e5c98d33534e38e00c3a|151e2395e9f0ed43156ff5be8a4f650f05030792bec6edf4a90d5c2d4b9ccbaa|c978230e96eadd32c3d55fd553d993826a0cb1818d6c69b3909fdbc5a361fa02|acc9704b80eacf86845ed9447ba9bea2ff7cab970876675d4da53420b1f374b8|549b23d19140ccaa3772a17db49f65e870538619e7207eace8c2930a8bdf7c2c|3a3097df9a7b4d149aa93321d5afe96d8931dd7e6c2e9f89fbc2a13fa427c1d7|a6d0f0e7b97927e77acd603530a0fe15b5d5a5199a86e557340d76d38765558a|3b45fb79399bf7af4b5ed4e2c315d7aebdb7873dc99481b00460dde65d77cca6|8820084d8eef7a0c98cafbdcef673baab63689d6ab584c1f7656eee26c648a95|c29bcea99697467de63b6816ae35596f2af39a34ec63328400cf08a6bc118cb6|7c1aa9745d72608bfd6537cd94e112049039a31e0cd2c2de4b4ea5a9677abfc7) ;;
    *) echo "STOP: live9.js on the server is not a version p175 was built on. Nothing changed."; exit 1;;
  esac
  H=$(sudo sha256sum $R | cut -d' ' -f1)
  case "$H" in
    19c86e97c7e73f56294c9b68d63a6a91a5e244f6590ab300fc8df2657426eeb3|7e0937efef992f43b1da2ed054043f2d20d4b3fa493bac2038051f26138464ae|576aad00b96c19662abc6f7218fb12670cf9d5120e8ea61c814407cf6359692a|6a4468bcc65bc1b2e5e5d739575d39331edadc35d37532b1f50fd71e29a55199|f3b4a10e1e091ec2c224c9eda1b6be03031a5c3dc80111fe1e584fc5be2ec07a|a1f9b9b0cbef24bc35cccbfefd2e678611d3e224b8dfa0061384920863693665|fd4fce6a34b925216619288fb4eb0fd5e3efb51acb9edee5341ac0a5661c9530) ;;
    *) echo "STOP: reserve7.js on the server is not a version p175 was built on (run p157 first). Nothing changed."; exit 1;;
  esac
fi
mkdir -p $B
[ -f $B/live9.js ] || sudo cp -p $F $B/
[ -f $B/reserve7.js ] || sudo cp -p $R $B/
sudo cp $S/live9.js $F
sudo cp $S/reserve7.js $R
sudo chown www-data:www-data $F $R
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P175-DEPLOYED
