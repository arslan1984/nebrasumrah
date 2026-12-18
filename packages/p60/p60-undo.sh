#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p60-bak
sudo cp -p "$B/HkRateUse.php" "$A/custom/Espo/Custom/Api/HkRateUse.php"
cd $A && sudo -u www-data php command.php clear-cache && sudo systemctl reload php8.3-fpm
echo P60-UNDONE
