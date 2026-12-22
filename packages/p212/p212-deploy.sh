#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p212; B=$HOME/p212-bak
V=$A/client/custom/src; CJ=$A/custom/Espo/Custom/Resources/metadata/app/client.json
mkdir -p $B
[ -f $B/client.json ] || sudo cp -p $CJ $B/
sudo cp $CJ /tmp/p212-client.json; sudo chown "$(id -u):$(id -g)" /tmp/p212-client.json
python3 $S/p212-addscript.py /tmp/p212-client.json | tee /tmp/p212.out
grep -q STOP /tmp/p212.out && { echo "Nothing changed."; rm -f /tmp/p212-client.json; exit 1; }
sudo cp $S/hk-partners.js $V/hk-partners.js
sudo cp /tmp/p212-client.json $CJ; rm -f /tmp/p212-client.json
sudo chown www-data:www-data $V/hk-partners.js $CJ
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P212-DEPLOYED
