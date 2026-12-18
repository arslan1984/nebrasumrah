#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p58; B=$HOME/p58-bak
RB=custom/Espo/Custom/Classes/HotelKurki/Accounting/RateBook.php; LJ=client/custom/src/views/c-rate-card/list.js
HU=custom/Espo/Custom/Api/HkRateUse.php; ED=custom/Espo/Custom/Resources/metadata/entityDefs/CRateCard.json
for f in $RB $LJ $HU; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
mkdir -p "$B"
for f in $RB $LJ $HU; do [ -f "$B/$(basename $f)" ] || sudo cp -p "$A/$f" "$B/$(basename $f)"; done
if [ ! -f "$B/entityDefs.state" ]; then if sudo test -f "$A/$ED"; then sudo cp -p "$A/$ED" "$B/CRateCard.json"; echo existed > "$B/entityDefs.state"; else echo none > "$B/entityDefs.state"; fi; fi
sudo cp $S/php/HkRateUse.php $A/$HU
sudo APP=$A python3 $S/patch_p58.py
sudo chown www-data:www-data $A/$HU $A/$RB $A/$LJ $A/$ED
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P58-DEPLOYED
