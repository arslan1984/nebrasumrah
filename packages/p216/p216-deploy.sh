#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p216; B=$HOME/p216-bak
mkdir -p $B
sudo -u www-data php -r 'chdir("'$A'"); require "bootstrap.php"; $a=new \Espo\Core\Application(); echo json_encode($a->getContainer()->get("config")->get("tabList"));' > "$B/tabList.json" || true
sudo cp $S/tab.php /tmp/pkg-tab215.php; sudo chmod 644 /tmp/pkg-tab215.php; sudo -u www-data php /tmp/pkg-tab215.php $A; sudo rm -f /tmp/pkg-tab215.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P215-DEPLOYED
