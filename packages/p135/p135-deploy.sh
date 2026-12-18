#!/bin/bash
# p135 - server speed: HTTP/2 + a little more compression. Only the two listen lines and the gzip lines change; no location blocks.
C=/etc/nginx/sites-enabled/espocrm.conf; B=$HOME/p135-bak
mkdir -p $B
[ -f $B/espocrm.conf ] || sudo cp -p $C $B/espocrm.conf
sudo sed -i 's|listen \[::\]:443 ssl ipv6only=on;|listen [::]:443 ssl http2 ipv6only=on;|; s|listen 443 ssl; # managed|listen 443 ssl http2; # managed|' $C
sudo sed -i 's|^\(\s*\)gzip_types text/css application/javascript application/json image/svg+xml;|\1gzip_types text/css text/plain text/javascript application/javascript application/json application/octet-stream image/svg+xml;\n\1gzip_vary on;\n\1gzip_comp_level 5;\n\1gzip_min_length 1024;|' $C
if sudo nginx -t 2>&1 | tee /tmp/p135.txt | grep -q "test is successful"; then
  sudo systemctl reload nginx && echo P135-DEPLOYED
else
  cat /tmp/p135.txt; sudo cp -p $B/espocrm.conf $C; sudo nginx -t; echo "P135 STOPPED: the web server did not accept the change, the original settings are back. Nothing changed."; exit 1
fi
