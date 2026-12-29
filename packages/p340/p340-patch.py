#!/usr/bin/env python3
# p340 (HKUN340): the UR keeps the hold's number; only the UB carries -1, -2. usage: p340-patch.py <list|receipt> <file>
import sys
kind, path = sys.argv[1], sys.argv[2]
s = open(path, encoding='utf-8').read()
if 'HKUN340' in s:
    print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1:
        print('ANCHOR found %d times: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
if kind == 'list':
    rep("all = (this.rows || []).filter(function (b) { return k === 'bk' ? b.stage !== 'UR' : true; });", "all = (this.rows || []).filter(function (b) { return k === 'bk' ? b.stage !== 'UR' : !b.tbaLineOf; }); /* HKUN340: Reservations lists the holds and the normal reservations; the bookings taken from a hold (200001-1, ...) are listed in Bookings and on the hold page */")
elif kind == 'receipt':
    rep("' #</span><b>' + e(b.name) + '</b></div></div>' +", "' #</span><b>' + e(fw.stage === 'UR' && b.tbaLineOf ? String(b.name).replace(/-\\d+$/, '') : b.name) + '</b></div></div>' + /* HKUN340: the UR keeps the hold number, only the UB has -1, -2 */")
open(path, 'w', encoding='utf-8').write(s + '\n// HKUN340\n')
print('patched', kind)
