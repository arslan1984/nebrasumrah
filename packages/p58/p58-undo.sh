#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p58-bak
RB=custom/Espo/Custom/Classes/HotelKurki/Accounting/RateBook.php; LJ=client/custom/src/views/c-rate-card/list.js
HU=custom/Espo/Custom/Api/HkRateUse.php; ED=custom/Espo/Custom/Resources/metadata/entityDefs/CRateCard.json
sudo cp -p "$B/RateBook.php" "$A/$RB"; sudo cp -p "$B/list.js" "$A/$LJ"; sudo cp -p "$B/HkRateUse.php" "$A/$HU"
if [ "$(cat $B/entityDefs.state)" = "existed" ]; then sudo cp -p "$B/CRateCard.json" "$A/$ED"; else sudo rm -f "$A/$ED"; fi
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild && sudo systemctl reload php8.3-fpm
echo P58-UNDONE
