#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p307; B=$HOME/p307-bak; W=$B/w
C=client/custom/src
declare -A F=(
 [badge]=$C/hk-badge.js [tba1]=$C/views/c-package-booking/tba1.js [pick]=$C/views/c-package-booking/tbapick1.js
 [reserve]=$C/views/c-package-booking/reserve7.js [confirm]=$C/views/c-package-booking/confirm7.js [live]=$C/views/c-package/live9.js
 [prep]=custom/Espo/Custom/Hooks/CPackageBooking/Prepare.php [tba]=custom/Espo/Custom/Classes/HotelKurki/Tba.php )
mkdir -p $W
for k in "${!F[@]}"; do
  f=$A/${F[$k]}; sudo test -f $f || { echo "STOP: $f not found. Nothing changed."; exit 1; }
  sudo grep -q "HKGR307" $f && { echo "STOP: already installed. Nothing changed."; exit 1; }
  ext=${f##*.}; sudo cat $f > $W/$k.$ext
  python3 $S/p307-patch.py $k $W/$k.$ext || { echo "STOP: patch of $k failed (an earlier package may be missing). Nothing changed."; exit 1; }
done
for k in "${!F[@]}"; do
  f=$A/${F[$k]}; ext=${f##*.}; mkdir -p $B/$(dirname ${F[$k]})
  [ -f $B/${F[$k]} ] || sudo cp -p $f $B/${F[$k]}
  sudo cp $W/$k.$ext $f; sudo chown www-data:www-data $f
done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P307-DEPLOYED
