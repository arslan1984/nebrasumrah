#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p211; B=$HOME/p211-bak; F=$A/client/custom/src/views/c-package-booking/receipt6.js
mkdir -p $B; [ -f $B/receipt6.js ] || sudo cp -p $F $B/
sudo cp $F /tmp/p211-r.js; sudo chown "$(id -u):$(id -g)" /tmp/p211-r.js
python3 $S/p211-patch.py /tmp/p211-r.js | tee /tmp/p211.out
grep -q STOP /tmp/p211.out && { echo "Nothing changed."; rm -f /tmp/p211-r.js; exit 1; }
sudo cp /tmp/p211-r.js $F; rm -f /tmp/p211-r.js; sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P205-DEPLOYED
