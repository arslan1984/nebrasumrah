#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p50; B=$HOME/p50-bak; C=$A/custom/Espo/Custom
FILES="custom/Espo/Custom/Resources/routes.json custom/Espo/Custom/Classes/HotelKurki/VoucherAccounts.php client/custom/src/views/c-rate-card/list.js client/custom/src/views/c-agent-ledger/list.js"
for f in $FILES; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
for f in $FILES; do mkdir -p "$B/$(dirname $f)"; [ -f "$B/$f" ] || sudo cp -p "$A/$f" "$B/$f"; done
sudo cp $S/php/ExchangeRates.php $C/Classes/HotelKurki/Accounting/ExchangeRates.php
sudo cp $S/php/HkRate.php $C/Api/HkRate.php
sudo php -l $C/Classes/HotelKurki/Accounting/ExchangeRates.php
sudo php -l $C/Api/HkRate.php
sudo APP=$A python3 $S/patch_p50.py
sudo php -l $C/Classes/HotelKurki/VoucherAccounts.php
sudo chown -R www-data:www-data $C $A/client/custom/src
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P50-DEPLOYED
