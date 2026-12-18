#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p27; B=$HOME/p27-bak; F=$A/custom/Espo/Custom/EntryPoints/PublicPackages.php
sudo test -f "$F" || { echo "MISSING $F - nothing changed"; exit 1; }
mkdir -p $B
[ -f $B/PublicPackages.php ] || sudo cp -p $F $B/PublicPackages.php
sudo APP=$A python3 $S/patch_p27.py
sudo php -l $F
sudo chown www-data:www-data $F
sudo systemctl reload php8.3-fpm
echo P27-DEPLOYED
