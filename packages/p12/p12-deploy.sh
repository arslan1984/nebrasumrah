#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p12
M=$A/custom/Espo/Custom/Resources/metadata/aclDefs
sudo mkdir -p $M
sudo cp $S/metadata/aclDefs/CTravelAgent.json $M/CTravelAgent.json
sudo chown www-data:www-data $M/CTravelAgent.json
cd $A && sudo -u www-data php command.php rebuild
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P12-DEPLOYED
