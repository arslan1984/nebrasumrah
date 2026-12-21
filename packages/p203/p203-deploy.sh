#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p203; B=$HOME/p203-bak; F=$A/client/custom/src/hk-login2.js
mkdir -p $B; [ -f $B/hk-login2.js ] || sudo cp -p $F $B/
sudo cp $F /tmp/p203-l.js; sudo chown "$(id -u):$(id -g)" /tmp/p203-l.js
python3 $S/p203-patch.py /tmp/p203-l.js | tee /tmp/p203.out
grep -q STOP /tmp/p203.out && { echo "Nothing changed."; rm -f /tmp/p203-l.js; exit 1; }
sudo cp /tmp/p203-l.js $F; rm -f /tmp/p203-l.js
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P203-DEPLOYED
