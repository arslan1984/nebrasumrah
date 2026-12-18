#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p72
sudo rm -f $A/custom/Espo/Custom/EntryPoints/PackageReport.php
sudo cp $S/tab.php /tmp/pkg-tab72.php; sudo chmod 644 /tmp/pkg-tab72.php; sudo -u www-data php /tmp/pkg-tab72.php $A undo
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P72-UNDONE
