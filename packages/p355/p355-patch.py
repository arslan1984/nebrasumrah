#!/usr/bin/env python3
# p355 (HKSO355): held-hotels pop-up sorted like the live package screen (Makkah hotels together, cheapest hotel first, cheapest Madinah hotel first inside). usage: p355-patch.py <hk-grlock.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKSO355' in s:
    print('already patched'); sys.exit(2)
a = "            var rows = (c.opts || []).map(function (o) {\n                var d = info[o.id] || {}, ok ="
if s.count(a) != 1:
    print('ANCHOR found %d times' % s.count(a)); sys.exit(1)
b = ("            /* HKSO355: same order as the live package screen: Makkah hotels together, cheapest hotel first; inside a Makkah hotel the cheapest Madinah hotel first */\n"
     "            var pr = function (o) { var r = o.rates || {}, v = [r.adultSharing, r.adultDouble, r.adultTriple, r.adultQuad].map(function (x) { return parseFloat(x) || 0; }).filter(function (x) { return x > 0; }); return v.length ? ((parseFloat(r.adultSharing) || 0) > 0 ? parseFloat(r.adultSharing) : Math.min.apply(null, v)) : 1e12; }, ky = function (o) { return String(o.mk || '').toUpperCase().replace(/\\s+/g, ' ').trim(); }, low = {};\n"
     "            c.opts = (c.opts || []).slice(); c.opts.forEach(function (o) { var k = ky(o); low[k] = Math.min(low[k] === undefined ? 1e12 : low[k], pr(o)); });\n"
     "            c.opts.sort(function (x, y) { var kx = ky(x), kz = ky(y); if (kx !== kz) { return low[kx] - low[kz] || (kx < kz ? -1 : 1); } return pr(x) - pr(y) || (String(x.md) < String(y.md) ? -1 : 1); });\n") + a
s = s.replace(a, b)
open(path, 'w', encoding='utf-8').write(s + '\n// HKSO355\n')
print('patched')
