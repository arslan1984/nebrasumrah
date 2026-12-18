#!/bin/bash
# Speeds up the server: http2, compression and caching in nginx, and more php workers. Backs everything up first and undoes itself if nginx does not accept the change.
set -e
S=$HOME/p111; B=$HOME/p111-bak; mkdir -p $B
F=$(sudo grep -l "crm.nebrasumrah.com" /etc/nginx/sites-enabled/* /etc/nginx/conf.d/*.conf 2>/dev/null | head -1)
[ -n "$F" ] || { echo "Could not find the nginx site file for crm.nebrasumrah.com. Nothing was changed."; exit 1; }
F=$(readlink -f "$F")
P=/etc/php/8.3/fpm/pool.d/www.conf
echo "nginx site file: $F"
[ -f $B/nginx-site.bak ] || sudo cp -p "$F" $B/nginx-site.bak
echo "$F" > $B/nginx-site.path
[ -f $B/www.conf.bak ] || sudo cp -p $P $B/www.conf.bak
cp "$F" /tmp/p111-site.conf 2>/dev/null || sudo cp "$F" /tmp/p111-site.conf
sudo chown $USER /tmp/p111-site.conf
python3 $S/hk_nginx_edit.py /tmp/p111-site.conf
sudo cp /tmp/p111-site.conf "$F"
if ! sudo nginx -t 2>/tmp/p111-nginx-test.txt; then
  echo "nginx did not accept the change, putting the old file back:"; cat /tmp/p111-nginx-test.txt
  sudo cp $B/nginx-site.bak "$F"; sudo nginx -t; exit 1
fi
sudo systemctl reload nginx
sudo sed -i -E 's/^pm\.max_children *=.*/pm.max_children = 12/; s/^pm\.start_servers *=.*/pm.start_servers = 4/; s/^pm\.min_spare_servers *=.*/pm.min_spare_servers = 2/; s/^pm\.max_spare_servers *=.*/pm.max_spare_servers = 6/' $P
if ! sudo php-fpm8.3 -t 2>/dev/null; then echo "php setting not accepted, putting the old one back"; sudo cp $B/www.conf.bak $P; exit 1; fi
sudo systemctl reload php8.3-fpm
echo
echo "== check"
curl -sI -k --http2 -H 'Accept-Encoding: gzip' https://crm.nebrasumrah.com/client/lib/templates.tpl | grep -iE "^(HTTP|content-encoding|cache-control|expires)"
echo P111-DEPLOYED
