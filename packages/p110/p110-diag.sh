#!/bin/bash
# read only: prints how the server is set up for speed, changes nothing
O=$HOME/p110-diag.txt
{
echo "== load / memory / cpu"; uptime; free -m | head -2; nproc
echo; echo "== nginx speed settings (gzip, http2, keepalive, cache)"
sudo nginx -T 2>/dev/null | grep -E "^\s*(gzip|gzip_types|gzip_comp_level|http2|listen|keepalive_timeout|expires|add_header Cache-Control|fastcgi_cache|open_file_cache|server_name)" | sed 's/^\s*//' | sort | uniq -c | sort -rn | head -40
echo; echo "== php opcache"
php -i 2>/dev/null | grep -E "^(opcache\.(enable|memory_consumption|validate_timestamps|revalidate_freq|jit|interned_strings_buffer|max_accelerated_files)|Zend OPcache|PHP Version)" 
echo; echo "== php-fpm pool"
sudo grep -hE "^\s*(pm|pm\.max_children|pm\.start_servers|pm\.min_spare_servers|pm\.max_spare_servers|pm\.max_requests)\s*=" /etc/php/8.3/fpm/pool.d/*.conf 2>/dev/null
echo; echo "== how fast the server answers (seconds, from the server itself)"
for u in https://crm.nebrasumrah.com/portal/ https://crm.nebrasumrah.com/client/lib/templates.tpl https://crm.nebrasumrah.com/client/lib/espo.js; do
  curl -s -o /dev/null -k -H 'Accept-Encoding: gzip' -w "%{time_starttransfer}s first byte, %{time_total}s total, %{size_download} bytes  $u\n" $u
done
echo; echo "== is templates.tpl compressed and cached"
curl -sI -k -H 'Accept-Encoding: gzip' https://crm.nebrasumrah.com/client/lib/templates.tpl | grep -iE "^(HTTP|content-type|content-encoding|cache-control|expires|content-length)"
} 2>&1 | tee $O
echo; echo "Saved to $O"
