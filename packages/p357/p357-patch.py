#!/usr/bin/env python3
# p357 (HKIV357): bigger, clearer action icons in the Reservations / Bookings lists. usage: p357-patch.py <hklist1.js>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKIV357' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:80])); sys.exit(1)
    s = s.replace(a, b)
rep(".ib{width:34px;height:34px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:1.5px solid #c9a646;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;cursor:pointer;padding:0;font-size:14px}",
    ".ib{width:40px;height:40px;display:inline-flex;align-items:center;justify-content:center;border-radius:9px;border:2px solid #0b2a5b;background:#0b2a5b;color:#fff;cursor:pointer;padding:0;font-size:19px;line-height:1}.ib i{font-size:19px;color:inherit}.ib[data-a=conf]{background:#1f8f4e;border-color:#176b3a;color:#fff}.ib[data-a=cancel]{background:#c0392b;border-color:#8f2a20;color:#fff}.ib[data-a=hot]{background:#fff3cf;border-color:#b8923a;color:#0b2a5b}.ib[data-a=book]{background:#d9b25f;border-color:#8a6a1d;color:#0b2a5b}")
rep(".ib.w{background:#fff;color:#0b2a5b}", ".ib.w{background:#fff3cf;color:#0b2a5b}")
rep(".ib.g{background:linear-gradient(135deg,#d9b25f,#f3d98b);color:#0b2a5b}", ".ib.g{background:#d9b25f;color:#0b2a5b}")
rep(".ib.r{background:#fff;color:#8a1c1c;border-color:#8a1c1c}", ".ib.r{background:#c0392b;color:#fff;border-color:#8f2a20}")
open(path, 'w', encoding='utf-8').write(s + '\n// HKIV357\n')
print('patched')
