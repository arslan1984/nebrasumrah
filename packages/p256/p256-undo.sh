#!/bin/bash
set -e
B=$HOME/p256-bak
[ -f $B/before.json ] || { echo "STOP: nothing to undo."; exit 1; }
sudo cp $B/before.json /tmp/p256-before.json; sudo chmod 644 /tmp/p256-before.json
sudo -u www-data php /tmp/p256-fix.php undo /tmp/p256-before.json
echo P256-UNDONE
