#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p193; B=$HOME/p193-bak
F=$A/custom/Espo/Custom/Resources/routes.json
g() { sudo sha256sum "$1" | cut -d' ' -f1; }
if [ ! -d $B ]; then
  [ "$(g $F)" = "03fec2500f61173c26a2e05d8e7bfba7bc5868f8654a62110b43ada585803536" ] || { echo "STOP: routes.json on the server is not the version this was built on. Nothing changed."; exit 1; }
fi
python3 -c "import json;json.load(open('$S/routes.json'))" || { echo "STOP: routes.json has an error. Nothing changed."; exit 1; }
mkdir -p $B
[ -f $B/routes.json ] || sudo cp -p $F $B/
sudo cp $S/routes.json $F
sudo chown www-data:www-data $F
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P193-DEPLOYED
