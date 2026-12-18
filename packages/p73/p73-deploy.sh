#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p73; V=$A/client/custom/src/views/c-package/umrah6.js
[ -f ~/p73-umrah6.js.bak ] || sudo cp -p $V ~/p73-umrah6.js.bak
[ -f ~/p73-cron.bak ] || { sudo cp -p /etc/cron.d/umrah-api-sync ~/p73-cron.bak 2>/dev/null || echo none > ~/p73-cron.bak; }
sudo cp $S/umrah6.js $V; sudo chown www-data:www-data $V
echo '* * * * * www-data /usr/bin/flock -n /tmp/umrah-api-sync.lock /usr/bin/php /var/www/espocrm/umrah-api-sync.php >> /var/www/espocrm/data/logs/umrah-api-sync.log 2>&1' | sudo tee /etc/cron.d/umrah-api-sync >/dev/null
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
cat $A/data/umrah-api.json | grep -o '"enabled":[a-z]*'
echo P73-DEPLOYED
