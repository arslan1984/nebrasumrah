#!/bin/bash
set -e
A=/var/www/espocrm
sudo rm -f $A/custom/Espo/Custom/Resources/metadata/aclDefs/CTravelAgent.json
cd $A && sudo -u www-data php command.php rebuild
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P12-UNDONE
