#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p30; B=$HOME/p30-bak; C=$A/custom/Espo/Custom
FILES="custom/Espo/Custom/Resources/routes.json custom/Espo/Custom/Resources/metadata/entityDefs/CPackageBooking.json client/custom/src/views/lead/detail.js client/custom/src/hk-badge.js"
for f in $FILES; do sudo test -f "$A/$f" || { echo "MISSING $f - nothing changed"; exit 1; }; done
for f in $FILES; do mkdir -p "$B/$(dirname $f)"; [ -f "$B/$f" ] || sudo cp -p "$A/$f" "$B/$f"; done
sudo cp $S/php/HkSeen.php $C/Api/HkSeen.php
sudo APP=$A python3 $S/patch_p30.py
sudo php -l $C/Api/HkSeen.php
sudo chown -R www-data:www-data $C $A/client/custom/src
cd $A && sudo -u www-data php rebuild.php
if [ ! -f $B/backfilled ]; then
  sudo -u www-data php -r '$c=[];foreach(["config","config-internal"] as $f){$p="/var/www/espocrm/data/$f.php";if(is_file($p)){$c=array_replace_recursive($c,include $p);}}$d=$c["database"];$p=new PDO("mysql:host=".$d["host"].(isset($d["port"])&&$d["port"]?";port=".$d["port"]:"").";dbname=".$d["dbname"].";charset=utf8mb4",$d["user"],$d["password"]);echo "existing bookings marked seen: ".$p->exec("UPDATE c_package_booking SET seen_at = created_at WHERE seen_at IS NULL")."\n";'
  touch $B/backfilled
fi
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo P30-DEPLOYED
