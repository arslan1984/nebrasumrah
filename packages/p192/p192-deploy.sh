#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p192; B=$HOME/p192-bak
V=$A/client/custom/src/views/c-package-booking; VP=$A/client/custom/src/views/c-package
C=$A/custom/Espo/Custom
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
chk() { [ "$(g $1)" = "$2" ] || { echo "STOP: $1 on the server is not the version this was built on. Nothing changed."; exit 1; }; }
if [ ! -d $B ]; then
  chk $C/Classes/HotelKurki/SeatSync.php 26f006a70dd6ea07d9ed95469a2750c01cf1ab020c386e926cc846e063008806
  chk $C/Classes/Jobs/ReleaseHolds.php b933d8580bb99f340466d537bb7a321835188e448f1bc286d729e1b84d19b6be
  chk $C/Controllers/AgentPortal.php 099f6ce885b053b47e390499083d0268b5f333a10487c046069417e233a80e7b
  chk $C/Controllers/CPackageBooking.php 84295dda00b7e8818d3e2066326bfdcc12687ae4e5af939b26422350a42989b3
  chk $C/Hooks/CPackageBooking/Prepare.php 7d13533615bf3ad16d7615e1e9027158dec690d3deed02fa8fb973d309de6312
  chk $V/reserve7.js 0c8331969dac9c8e46a39d71383e5eec3bf265aa573841820c2381c5eeb69130
  chk $V/confirm7.js 528a543cc5d767a3d9e779d6add7be255d79547cbca5606bef0cca66741842de
  chk $V/receipt6.js 3e89a1ece492dab451f0c05ada941bce8f4f10bd5ad5e1600ba11dd9682592ec
  chk $VP/live9.js af381c926a2c401de49e9cb0ce97027c8c52d61b96f68a9562373a0501be8fd4
fi
for f in SeatSync.php ReleaseHolds.php AgentPortal.php CPackageBooking.php Hooks/Prepare.php p192-resync.php; do php -l $S/$f >/dev/null 2>&1 || { echo "STOP: $f has an error. Nothing changed."; exit 1; }; done
mkdir -p $B
[ -f $B/SeatSync.php ] || sudo cp -p $C/Classes/HotelKurki/SeatSync.php $B/
[ -f $B/ReleaseHolds.php ] || sudo cp -p $C/Classes/Jobs/ReleaseHolds.php $B/
[ -f $B/AgentPortal.php ] || sudo cp -p $C/Controllers/AgentPortal.php $B/
[ -f $B/CPackageBooking.php ] || sudo cp -p $C/Controllers/CPackageBooking.php $B/
[ -f $B/Prepare.php ] || sudo cp -p $C/Hooks/CPackageBooking/Prepare.php $B/
for f in reserve7.js confirm7.js receipt6.js; do [ -f $B/$f ] || sudo cp -p $V/$f $B/; done
[ -f $B/live9.js ] || sudo cp -p $VP/live9.js $B/
sudo cp $S/SeatSync.php $C/Classes/HotelKurki/
sudo cp $S/ReleaseHolds.php $C/Classes/Jobs/
sudo cp $S/AgentPortal.php $S/CPackageBooking.php $C/Controllers/
sudo cp $S/Hooks/Prepare.php $C/Hooks/CPackageBooking/
sudo cp $S/reserve7.js $S/confirm7.js $S/receipt6.js $V/
sudo cp $S/live9.js $VP/
sudo chown www-data:www-data $C/Classes/HotelKurki/SeatSync.php $C/Classes/Jobs/ReleaseHolds.php $C/Controllers/AgentPortal.php $C/Controllers/CPackageBooking.php $C/Hooks/CPackageBooking/Prepare.php $V/reserve7.js $V/confirm7.js $V/receipt6.js $VP/live9.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
sudo -u www-data php $S/p192-resync.php || echo "NOTE: the one-time seat re-count did not run; it happens by itself at the next booking of each flight."
echo P192-DEPLOYED
