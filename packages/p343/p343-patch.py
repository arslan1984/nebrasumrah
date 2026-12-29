#!/usr/bin/env python3
# p343 (HKRB343): a booking taken from a hold is listed in Reservations (Confirmed once it is a UB) under the hold's UR number. usage: p343-patch.py <file>
import sys
path = sys.argv[1]
s = open(path, encoding='utf-8').read()
if 'HKRB343' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep(": !b.tbaLineOf; });", ": true; }); /* HKRB343 */")
rep("var row = k === 'res' ? [e(b.name) + eye,", "var row = k === 'res' ? [e(b.tbaLineOf ? String(b.name).replace(/-\\d+$/, '') : b.name) + eye + (b.tbaLineOf && b.stage !== 'UR' ? '<div style=\"font-size:12px;color:#64748b;margin-top:4px\">Booking UB ' + e(b.name) + '</div>' : ''),")
open(path, 'w', encoding='utf-8').write(s + '\n// HKRB343\n')
print('patched')
