#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p194; B=$HOME/p194-bak
F=$A/custom/Espo/Custom/Resources/routes.json
mkdir -p $B
[ -f $B/routes.json ] || sudo cp -p $F $B/
sudo cp $F $S/routes.work.json
sudo chmod 644 $S/routes.work.json
R=$(python3 $S/p194-addroute.py $S/routes.work.json) || { echo "STOP: could not read routes.json. Nothing changed."; exit 1; }
if [ "$R" = "ALREADY" ]; then echo "The route is already there. Nothing to change."; exit 0; fi
sudo cp $S/routes.work.json $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P194-DEPLOYED
