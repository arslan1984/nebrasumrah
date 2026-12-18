#!/bin/bash
C=/etc/nginx/sites-enabled/espocrm.conf; B=$HOME/p135-bak
[ -f $B/espocrm.conf ] || { echo "Nothing to undo."; exit 1; }
sudo cp -p $B/espocrm.conf $C
sudo nginx -t && sudo systemctl reload nginx && echo P135-UNDONE
