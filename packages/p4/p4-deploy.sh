#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p4; J=$A/client/custom/src/hk-login2.js
grep -q HKGV $J || { echo "STOP: guest videos (gv1) not installed"; exit 1; }
[ -f ~/p4-hk-login2.js.bak ] || sudo cp -p $J ~/p4-hk-login2.js.bak
sudo python3 $S/patch_p4.py $J
sudo chown www-data:www-data $J
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P4-DEPLOYED
