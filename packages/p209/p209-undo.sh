#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p209-bak; V=$A/client/custom/src
[ -d $B ] || { echo "Nothing to undo."; exit 1; }
for f in views/c-package/live9.js views/c-air-group/live3.js views/dashlets/revenue-summary.js views/dashlets/payment-overview.js; do sudo cp -p $B/$f $V/$f; done
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P209-UNDONE
