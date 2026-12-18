#!/bin/bash
set -e
A=/var/www/espocrm
sudo rm -f $A/custom/Espo/Custom/EntryPoints/FlightMovement.php $A/custom/Espo/Custom/EntryPoints/StayPending.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P2-UNDONE
