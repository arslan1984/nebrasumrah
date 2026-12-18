#!/bin/bash
set -e
A=/var/www/espocrm
sudo cp -p ~/p73-umrah6.js.bak $A/client/custom/src/views/c-package/umrah6.js
if grep -q none ~/p73-cron.bak; then sudo rm -f /etc/cron.d/umrah-api-sync; else sudo cp -p ~/p73-cron.bak /etc/cron.d/umrah-api-sync; fi
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P73-UNDONE
