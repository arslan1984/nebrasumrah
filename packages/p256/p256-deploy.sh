#!/bin/bash
set -e
S=$HOME/p256; B=$HOME/p256-bak
mkdir -p $B
[ -f $B/before.json ] && { echo "STOP: already run. Nothing changed."; exit 1; }
sudo cp $S/p256-fix.php /tmp/p256-fix.php; sudo chmod 644 /tmp/p256-fix.php
sudo -u www-data php /tmp/p256-fix.php apply /tmp/p256-before.json
sudo cp /tmp/p256-before.json $B/before.json
cd /var/www/espocrm && sudo -u www-data php command.php clear-cache
echo P256-DEPLOYED
