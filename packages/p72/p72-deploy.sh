#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p72; B=$HOME/p72-bak
sudo test -d $A/vendor/dompdf/dompdf || { echo "PDF library (dompdf) not found - nothing changed"; exit 1; }
mkdir -p "$B"
sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
sudo mkdir -p $A/custom/Espo/Custom/EntryPoints
sudo cp $S/PackageReport.php $A/custom/Espo/Custom/EntryPoints/PackageReport.php
sudo chown www-data:www-data $A/custom/Espo/Custom/EntryPoints/PackageReport.php
sudo cp $S/tab.php /tmp/pkg-tab72.php; sudo chmod 644 /tmp/pkg-tab72.php; sudo -u www-data php /tmp/pkg-tab72.php $A
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache && sudo -u www-data php command.php rebuild
sudo systemctl reload php8.3-fpm
echo P72-DEPLOYED
