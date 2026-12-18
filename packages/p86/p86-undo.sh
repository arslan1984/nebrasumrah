#!/bin/bash
set -e
A=/var/www/espocrm
sudo cp -p ~/p86-hk-login2.js.bak $A/client/custom/src/hk-login2.js
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P86-UNDONE
