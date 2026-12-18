#!/bin/bash
set -e
A=/var/www/espocrm
sudo cp -p ~/p84-index3.js.bak $A/client/custom/src/views/my-team/index3.js
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P84-UNDONE
