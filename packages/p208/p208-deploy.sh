#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p208; B=$HOME/p208-bak; F=$A/client/custom/src/views/c-package-booking/receipt6.js
mkdir -p $B; [ -f $B/receipt6.js ] || sudo cp -p $F $B/
sudo cp $F /tmp/p208-r.js; sudo chown "$(id -u):$(id -g)" /tmp/p208-r.js
python3 $S/p208-patch.py /tmp/p208-r.js | tee /tmp/p208.out
grep -q STOP /tmp/p208.out && { echo "Nothing changed."; rm -f /tmp/p208-r.js; exit 1; }
sudo cp /tmp/p208-r.js $F; rm -f /tmp/p208-r.js; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P205-DEPLOYED
