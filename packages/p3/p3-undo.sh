#!/bin/bash
set -e
A=/var/www/espocrm
sudo rm -f $A/custom/Espo/Custom/EntryPoints/VoucherAnalysis.php $A/custom/Espo/Custom/EntryPoints/GroupReport.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P3-UNDONE
