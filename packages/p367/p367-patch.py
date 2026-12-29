#!/usr/bin/env python3
# p367 (HKRV367): in the new reservation document the plane of the return flight points the other way. usage: p367-patch.py <receipt6.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKRV367' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep("var fl = legs.map(function (l) {\n                    return '<div class=\"fr2\"><b>' + e(String(l.depCode || '').toUpperCase()) + '</b><span class=\"pl2\">",
    "var fl = legs.map(function (l, i) {\n                    var back = i > 0 && (String(l.destCode || '').toUpperCase() === String(legs[0].depCode || '').toUpperCase() || i === legs.length - 1); /* HKRV367 */\n                    return '<div class=\"fr2\"><b>' + e(String(l.depCode || '').toUpperCase()) + '</b><span class=\"pl2' + (back ? ' rv' : '') + '\">")
rep(".hk-rc .fr2 .pl2{color:#d9b25f}", ".hk-rc .fr2 .pl2{color:#d9b25f;display:inline-block}.hk-rc .fr2 .pl2.rv{transform:scaleX(-1)}")
open(path, 'w', encoding='utf-8').write(s + '\n// HKRV367\n')
print('patched')
