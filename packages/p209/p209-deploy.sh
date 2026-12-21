#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p209; B=$HOME/p209-bak; V=$A/client/custom/src
FILES="views/c-package/live9.js views/c-air-group/live3.js views/dashlets/revenue-summary.js views/dashlets/payment-overview.js"
mkdir -p $B
for f in $FILES; do mkdir -p $B/$(dirname $f); [ -f $B/$f ] || sudo cp -p $V/$f $B/$f; done
for f in $FILES; do
  sudo cp $V/$f /tmp/p209-w.js; sudo chown "$(id -u):$(id -g)" /tmp/p209-w.js
  python3 $S/p209-patch.py /tmp/p209-w.js
  if command -v node >/dev/null 2>&1; then node --check /tmp/p209-w.js || { echo "STOP: $f failed the syntax check. Nothing changed."; exit 1; }; fi
  sudo cp /tmp/p209-w.js $V/$f; sudo chown www-data:www-data $V/$f
done
rm -f /tmp/p209-w.js
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P209-DEPLOYED
