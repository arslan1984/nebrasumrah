#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p254; B=$HOME/p254-bak; W=$B/w
H=$A/custom/Espo/Custom/Hooks/CPackageBooking
mkdir -p $W
sudo grep -q "HKNOAP254" $H/AutoPay.php && { echo "STOP: already installed. Nothing changed."; exit 1; }
sudo cat $H/AutoPay.php > $W/AutoPay.php
python3 - $W/AutoPay.php <<'PY' || { echo "STOP: patch failed. Nothing changed."; exit 1; }
import sys
p=sys.argv[1]; s=open(p).read()
a="        if (!$this->user->isPortal() || !$e->isNew() || $o->get('hkSystem') || $e->get('status') !== 'On Hold') {"
if s.count(a)!=1: sys.exit(1)
s=s.replace(a,"        return; /* HKNOAP254: a reservation (UR) is always On Hold for every agent; the booking is charged to the account only at Confirm for Travelling */\n\n"+a)
open(p,'w').write(s)
PY
php -l $W/AutoPay.php >/dev/null || { echo "STOP: php check failed. Nothing changed."; exit 1; }
[ -f $B/AutoPay.php ] || sudo cp -p $H/AutoPay.php $B/AutoPay.php
sudo cp $W/AutoPay.php $H/AutoPay.php; sudo chown www-data:www-data $H/AutoPay.php
T=$(date +%s)
sudo sed -i "s/'cacheTimestamp' => [0-9]*/'cacheTimestamp' => $T/; s/'appTimestamp' => [0-9]*/'appTimestamp' => $T/" $A/data/config.php
cd $A && sudo -u www-data php command.php clear-cache
sudo systemctl reload php8.3-fpm
echo "--- Reservations (UR) already saved as Confirmed by the old rule (read only, nothing changed):"
eval $(sudo php -r '$c=include "'$A'/data/config.php";$d=$c["database"];echo "DBH=".escapeshellarg($d["host"]??"localhost")." DBN=".escapeshellarg($d["dbname"])." DBU=".escapeshellarg($d["user"])." DBP=".escapeshellarg($d["password"]).";";')
MYSQL_PWD="$DBP" mysql -h "$DBH" -u "$DBU" "$DBN" -e "SELECT name, status, stage, payment_method, paid_amount, total_amount FROM c_package_booking WHERE deleted=0 AND stage='UR' AND status='Confirmed';" || echo "(could not list)"
echo P254-DEPLOYED
