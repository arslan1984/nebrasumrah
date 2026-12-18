#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p82; B=$HOME/p82-bak; M=$A/custom/Espo/Custom/Controllers/MyTeam.php; V=$A/client/custom/src/views/my-team/index.js
mkdir -p $B
for f in $M $V; do [ -f $B/$(basename $f) ] || sudo cp -p $f $B/; done
sudo php -l $S/MyTeam.php >/dev/null
sudo cp $S/MyTeam.php $M; sudo cp $S/index.js $V; sudo chown www-data:www-data $M $V
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P82-DEPLOYED
