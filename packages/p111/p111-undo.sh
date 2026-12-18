#!/bin/bash
set -e
B=$HOME/p111-bak; F=$(cat $B/nginx-site.path)
sudo cp $B/nginx-site.bak "$F"; sudo nginx -t && sudo systemctl reload nginx
sudo cp $B/www.conf.bak /etc/php/8.3/fpm/pool.d/www.conf; sudo systemctl reload php8.3-fpm
echo P111-UNDONE
