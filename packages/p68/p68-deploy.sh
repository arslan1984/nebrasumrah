#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p68; B=$HOME/p68-bak; CR=$A/custom/Espo/Custom/Resources; CJ=$A/client/custom/src
sudo test -d $A/vendor/dompdf/dompdf || { echo "PDF library (dompdf) not found - nothing changed"; exit 1; }
mkdir -p "$B"
for f in custom/Espo/Custom/Resources/routes.json custom/Espo/Custom/Controllers/MyTeam.php client/custom/src/hk-ask.js; do [ -f "$B/$(basename $f)" ] || sudo cp -p "$A/$f" "$B/$(basename $f)"; done
[ -f "$B/tabList.json" ] || sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
echo "--- other places that still say the old menu names (for your information):"; sudo grep -rl "Manage Packages\|Manage Groups" $A/custom $A/client/custom/src 2>/dev/null | grep -v "\.bak" || true
sudo mkdir -p $CR/metadata/scopes $CR/metadata/clientDefs $CJ/controllers $CJ/views/pkg-report
sudo cp $S/php/HkPkgReport.php $A/custom/Espo/Custom/Api/HkPkgReport.php
sudo cp $S/scope.json $CR/metadata/scopes/PkgReport.json
sudo cp $S/clientDefs.json $CR/metadata/clientDefs/PkgReport.json
sudo cp $S/controller.js $CJ/controllers/pkg-report.js
sudo cp $S/index.js $CJ/views/pkg-report/index.js
sudo APP=$A python3 $S/patch_p68.py
sudo chown -R www-data:www-data $CR/metadata $CR/routes.json $CJ/controllers $CJ/views $CJ/hk-ask.js $A/custom/Espo/Custom/Api/HkPkgReport.php $A/custom/Espo/Custom/Controllers/MyTeam.php
sudo cp $S/tab.php /tmp/pkg-tab.php; sudo chmod 644 /tmp/pkg-tab.php; sudo -u www-data php /tmp/pkg-tab.php $A
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P68-DEPLOYED
