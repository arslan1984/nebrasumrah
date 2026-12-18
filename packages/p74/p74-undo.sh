#!/bin/bash
set -e
A=/var/www/espocrm
sudo cp -p ~/p74-live9.js.bak $A/client/custom/src/views/c-package/live9.js
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P74-UNDONE
