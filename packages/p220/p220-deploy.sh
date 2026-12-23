#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p220; B=$HOME/p220-bak; W=$B/w
AA=$A/custom/Espo/Custom/Controllers/AgentApply.php
MT=$A/custom/Espo/Custom/Controllers/MyTeam.php
JS=$A/client/custom/src/views/my-team/index3.js
for f in $AA $MT $JS; do [ -f $f ] || { echo "STOP: $f not found. Nothing changed."; exit 1; }; done
sudo grep -q "HKSUBAPP220" $AA && { echo "STOP: already installed. Nothing changed."; exit 1; }
mkdir -p $W
sudo cat $AA > $W/AA.php; sudo cat $MT > $W/MT.php; sudo cat $JS > $W/I3.js
python3 $S/p220-patch.py apply $W/AA.php
python3 $S/p220-patch.py team $W/MT.php
python3 $S/p220-patch.py js $W/I3.js
php -l $W/AA.php >/dev/null && php -l $W/MT.php >/dev/null || { echo "STOP: a patched file has an error. Nothing changed."; exit 1; }
[ -f $B/AgentApply.php ] || sudo cp -p $AA $B/AgentApply.php
[ -f $B/MyTeam.php ] || sudo cp -p $MT $B/MyTeam.php
[ -f $B/index3.js ] || sudo cp -p $JS $B/index3.js
sudo cp $W/AA.php $AA; sudo cp $W/MT.php $MT; sudo cp $W/I3.js $JS
sudo chown www-data:www-data $AA $MT $JS
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P220-DEPLOYED
