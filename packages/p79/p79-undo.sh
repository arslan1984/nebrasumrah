#!/bin/bash
set -e
A=/var/www/espocrm
sudo cp -p ~/p79-hk-ask.js.bak $A/client/custom/src/hk-ask.js
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P79-UNDONE
