#!/bin/bash
set -e
sudo cp -p $HOME/p27-bak/PublicPackages.php /var/www/espocrm/custom/Espo/Custom/EntryPoints/PublicPackages.php
sudo systemctl reload php8.3-fpm
echo P27-UNDONE
