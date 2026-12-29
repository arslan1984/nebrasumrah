#!/usr/bin/env python3
# p358 (HKIS358): action icons a proper size, always in one row. usage: p358-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKIS358' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep(".ib{width:40px;height:40px;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;border:2px solid #0b2a5b;background:#0b2a5b;color:#fff;cursor:pointer;padding:0;font-size:19px;line-height:1}.ib i{font-size:19px;color:inherit}",
    ".ib{width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;border:1.5px solid #0b2a5b;background:#0b2a5b;color:#fff;cursor:pointer;padding:0;font-size:13px;line-height:1;flex:0 0 auto}.ib i{font-size:13px;color:inherit}")
rep(".acs{flex-direction:row;flex-wrap:wrap;gap:6px;align-items:center}", ".acs{flex-direction:row;flex-wrap:nowrap;gap:4px;align-items:center;justify-content:flex-start}")
open(path, 'w', encoding='utf-8').write(s + '\n// HKIS358\n')
print('patched')
