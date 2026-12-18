#!/bin/bash
set -e
A=/var/www/espocrm; S=$HOME/p34; B=$HOME/p33-bak
[ -f $B/removed.json ] && sudo php $S/restore.php $B/removed.json
cd $A && sudo -u www-data php command.php clear-cache
echo P34-UNDONE
