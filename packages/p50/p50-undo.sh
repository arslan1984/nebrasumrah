#!/bin/bash
set -e
A=/var/www/espocrm; B=$HOME/p50-bak; C=$A/custom/Espo/Custom
for f in custom/Espo/Custom/Resources/routes.json custom/Espo/Custom/Classes/HotelKurki/VoucherAccounts.php client/custom/src/views/c-rate-card/list.js client/custom/src/views/c-agent-ledger/list.js; do sudo cp -p "$B/$f" "$A/$f"; done
sudo rm -f $C/Classes/HotelKurki/Accounting/ExchangeRates.php $C/Api/HkRate.php
sudo chown -R www-data:www-data $C $A/client/custom/src
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P50-UNDONE
